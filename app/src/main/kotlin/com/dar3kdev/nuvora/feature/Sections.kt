package com.dar3kdev.nuvora.feature

import android.animation.ValueAnimator
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.windowInsetsTopHeight
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.PagerState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableIntState
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.zIndex
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.State
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.ControlShape
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.LAND
import com.dar3kdev.nuvora.design.LocalAmbience
import com.dar3kdev.nuvora.design.Margin
import com.dar3kdev.nuvora.design.OverSky
import com.dar3kdev.nuvora.design.Skeleton
import com.dar3kdev.nuvora.design.StatusBarInk
import com.dar3kdev.nuvora.design.Symbol
import com.dar3kdev.nuvora.design.Walker
import com.dar3kdev.nuvora.design.World
import com.dar3kdev.nuvora.design.isRoomy
import com.dar3kdev.nuvora.design.settle
import com.dar3kdev.nuvora.design.spotOf
import com.dar3kdev.nuvora.design.yields
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.feature.accounts.AccountsHeader
import com.dar3kdev.nuvora.feature.accounts.accounts
import com.dar3kdev.nuvora.feature.home.HomeExtras
import com.dar3kdev.nuvora.feature.home.HomeHeader
import com.dar3kdev.nuvora.feature.home.home
import com.dar3kdev.nuvora.feature.movements.MovementsHeader
import com.dar3kdev.nuvora.feature.movements.movements
import com.dar3kdev.nuvora.feature.pockets.PocketsHeader
import com.dar3kdev.nuvora.feature.pockets.pockets
import com.dar3kdev.nuvora.feature.shared.LocalPreferences
import com.dar3kdev.nuvora.feature.shared.WaitingActions
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.Section
import kotlin.math.roundToInt
import kotlinx.coroutines.launch

/** The icon of a section, and the one it has while it is on screen. */
private val Section.icons: Pair<Int, Int>
    get() = when (this) {
        Section.Home -> Icons.Home to Icons.HomeOpen
        Section.Movements -> Icons.Transactions to Icons.TransactionsOpen
        Section.Pockets -> Icons.Pocket to Icons.PocketOpen
        Section.Accounts -> Icons.Card to Icons.CardOpen
    }

/** The four sections, side by side: swiping the screen or pressing the bar goes to another one. */
@Composable
fun Sections(
    state: State,
    pager: PagerState,
    onOpen: (Screen) -> Unit,
    onMonth: (Month?) -> Unit,
    onHide: () -> Unit,
    waiting: WaitingActions,
    extras: HomeExtras = HomeExtras(),
    onRefresh: () -> Unit = {},
) {
    val scope = rememberCoroutineScope()
    val preferences = LocalPreferences.current
    var filter by rememberSaveable { mutableStateOf<MovementType?>(null) }
    val lists = Section.entries.map { rememberLazyListState() }
    val land = rememberLand(pager, lists)
    // Something was written down: it is glad to see it.
    var known by rememberSaveable { mutableStateOf<Long?>(null) }
    val now = state.book?.summary?.available
    LaunchedEffect(now) {
        if (known != null && now != null && now != known) land.walker.jump(2)
        known = now ?: known
    }
    StatusBarInk(overSky = !land.isAway)
    val go = { section: Section ->
        scope.launch {
            // Pressing the one that is open goes back to its beginning.
            if (pager.currentPage == section.ordinal) lists[section.ordinal].animateScrollToItem(0)
            else pager.animateScrollToPage(section.ordinal)
        }
        Unit
    }
    Box(Modifier.fillMaxSize()) {
        // Stretching at its ends would take what is written away from its land.
        HorizontalPager(pager, key = { it }, overscrollEffect = null) { page ->
            SectionList(
                state, lists[page], onRefresh, onRetry = { onMonth(null) },
                sky = {
                    OverLand(land, page) {
                        when (Section.entries[page]) {
                            Section.Home -> HomeHeader(state, preferences, onHide, onOpen)
                            Section.Movements -> MovementsHeader(state, onMonth, onOpen)
                            Section.Pockets -> PocketsHeader(state.book, onOpen)
                            Section.Accounts -> AccountsHeader(state.book, onOpen)
                        }
                    }
                },
            ) { book ->
                when (Section.entries[page]) {
                    Section.Home -> home(state, book, onOpen, onMonth, waiting, preferences, extras, go)
                    Section.Movements -> movements(state, book, onOpen, waiting, filter) { filter = it }
                    Section.Pockets -> pockets(book, onOpen)
                    Section.Accounts -> accounts(book, onOpen)
                }
            }
        }
        // Behind them, but measured after: it is as tall as what they write over it.
        World(
            land.walker, Modifier.zIndex(-1f).fillMaxWidth().tall(land::height), land::place, land::scrolled,
            eyesClosed = preferences.hideAmounts,
        )
        UnderClock(land)
        Island(
            pager.targetPage,
            // Without an account there is nowhere to write a movement down.
            canAdd = state.book?.openAccounts?.isNotEmpty() == true,
            onSection = go,
            onAdd = { onOpen(Screen.Movement()) },
            Modifier.align(Alignment.BottomCenter),
        )
    }
}

/** What goes under the clock of the phone would be read together with it: first the sky covers it, and then the page. */
@Composable
private fun UnderClock(land: Land) {
    val light = LocalAmbience.current
    val page = MaterialTheme.colorScheme.background
    Box(
        Modifier.fillMaxWidth().windowInsetsTopHeight(WindowInsets.statusBars).drawBehind {
            val seen = (land.scrolled() / 24.dp.toPx()).coerceIn(0f, 1f)
            if (seen == 0f) return@drawBehind
            val sky = lerp(light.sky, light.horizon, (land.scrolled() / maxOf(land.height(), 1f)).coerceIn(0f, 1f))
            drawRect(lerp(sky, page, land.gone()), alpha = seen)
        },
    )
}

/** Where the land ends for the clock of the phone, and in how much it becomes the page. */
private val END = 104.dp
private val FADE = 56.dp

/** How much of the land is left for the space before the first card. */
private val OVERLAP = 16.dp

/** Where the sections are in the land, and how much of it is in sight. */
private class Land(
    private val pager: PagerState,
    private val lists: List<LazyListState>,
    /** What each one writes over the sky, with the land under it. */
    val heights: List<MutableIntState>,
    val walker: Walker,
    val width: Float,
    private val density: Float,
) {
    fun place() = (pager.currentPage + pager.currentPageOffsetFraction).coerceIn(0f, lists.lastIndex.toFloat())

    /** Halfway between two sections, halfway between what each one has. */
    private fun between(of: (Int) -> Int): Float {
        val at = place()
        val page = at.toInt()
        val next = minOf(page + 1, lists.lastIndex)
        return of(page) + (of(next) - of(page)) * (at - page)
    }

    fun height() = between { heights[it].intValue }

    private fun scrolledIn(page: Int): Int {
        val list = lists[page]
        val height = heights[page].intValue
        return if (list.firstVisibleItemIndex > 0) height else minOf(list.firstVisibleItemScrollOffset, height)
    }

    fun scrolled() = between(::scrolledIn)

    private fun goneFrom(height: Float, scrolled: Float) =
        if (height == 0f) 0f else ((scrolled - height + END.value * density) / (FADE.value * density)).coerceIn(0f, 1f)

    /** From 0 to 1, how much of it is already out of the screen. */
    fun gone() = goneFrom(height(), scrolled())

    val isAway by derivedStateOf {
        val page = pager.currentPage
        goneFrom(heights[page].intValue.toFloat(), scrolledIn(page).toFloat()) > 0.5f
    }
}

@Composable
private fun rememberLand(pager: PagerState, lists: List<LazyListState>): Land {
    val width = LocalWindowInfo.current.containerDpSize.width.value
    val density = LocalDensity.current.density
    // Kept: coming back to a list that is halfway down, its beginning is not there to be measured.
    val heights = rememberSaveable(saver = listSaver({ all -> all.map { it.intValue } }, { all -> all.map(::mutableIntStateOf) })) {
        List(lists.size) { mutableIntStateOf(0) }
    }
    val land = remember(pager, width, density) { Land(pager, lists, heights, Walker(spotOf(pager.currentPage, width)), width, density) }
    // It comes along to where the person goes.
    LaunchedEffect(land, pager.targetPage) {
        val spot = spotOf(pager.targetPage, width)
        if (ValueAnimator.areAnimatorsEnabled()) land.walker.go(spot) else land.walker.put(spot)
    }
    return land
}

/** As tall as what is measured somewhere else, without composing again when it changes. */
private fun Modifier.tall(height: () -> Float) = layout { content, limits ->
    val tall = height().roundToInt()
    val placed = content.measure(limits.copy(minHeight = tall, maxHeight = tall))
    layout(placed.width, tall) { placed.place(0, 0) }
}

/** What a section writes over the sky and, under it, the land. Touching it calls the rabbit. */
@Composable
private fun OverLand(land: Land, page: Int, content: @Composable ColumnScope.() -> Unit) = OverSky {
    val touch = LocalHapticFeedback.current
    // Asked only when it is touched: while a page is being placed it can still be out of the screen, and asking fails.
    val ground = remember { arrayOfNulls<LayoutCoordinates>(1) }
    val overlap = with(LocalDensity.current) { OVERLAP.roundToPx() }
    Column(Modifier.fillMaxWidth().onSizeChanged { land.heights[page].intValue = it.height + overlap }) {
        Column(Modifier.statusBarsPadding().padding(top = 12.dp), Arrangement.spacedBy(12.dp), content = content)
        Spacer(
            Modifier.fillMaxWidth().height(LAND - OVERLAP).onGloballyPositioned { ground[0] = it }
                .pointerInput(land) {
                    detectTapGestures {
                        val at = ground[0]?.takeIf(LayoutCoordinates::isAttached)?.localToWindow(it) ?: return@detectTapGestures
                        touch.performHapticFeedback(HapticFeedbackType.ContextClick)
                        land.walker.touch(page * land.width + at.x.toDp().value)
                    }
                },
        )
    }
}

/** Also with the camera of a phone on its side. */
private val bars: WindowInsets
    @Composable get() = WindowInsets.systemBars.union(WindowInsets.displayCutout)

/** What the sections have in common: their margins, what went wrong and the wait for the first time. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SectionList(
    state: State,
    list: LazyListState,
    onRefresh: () -> Unit,
    onRetry: () -> Unit,
    sky: @Composable () -> Unit,
    content: LazyListScope.(Book) -> Unit,
) {
    var pulled by remember { mutableStateOf(false) }
    val bars = bars
    if (!state.loading) LaunchedEffect(Unit) { pulled = false }
    PullToRefreshBox(
        isRefreshing = pulled && state.loading,
        onRefresh = {
            pulled = true
            onRefresh()
        },
        Modifier.fillMaxSize(),
    ) {
        // On a tablet, rows as long as the screen are hard to follow.
        LazyColumn(
            Modifier.fillMaxSize().windowInsetsPadding(bars.only(WindowInsetsSides.Horizontal)).wrapContentWidth().widthIn(max = 720.dp),
            list,
            // The island covers the end of the screen.
            contentPadding = PaddingValues(
                start = Margin, end = Margin, bottom = 112.dp + WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding(),
            ),
            verticalArrangement = Arrangement.spacedBy(24.dp),
            // Pulling from the top reads again. At the end, stretching would move what is over the land.
            overscrollEffect = null,
        ) {
            item("sky") { sky() }
            if (state.loadError != null) {
                item("error") {
                    CardBox {
                        ErrorText(state.loadError, Modifier.padding(16.dp, 12.dp, 16.dp, 0.dp))
                        TextButton(onClick = onRetry, Modifier.padding(horizontal = 4.dp)) { Text("Reintentar") }
                    }
                }
            }
            if (state.book != null) content(state.book)
            else if (state.loadError == null) {
                item("loading") { Skeleton() }
            }
        }
    }
}

/** Over the end of the screen: the sections and, between them, the most frequent task. */
@Composable
private fun Island(
    current: Int,
    canAdd: Boolean,
    onSection: (Section) -> Unit,
    onAdd: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = MaterialTheme.colorScheme
    val roomy = LocalWindowInfo.current.containerDpSize.isRoomy
    Surface(
        modifier.windowInsetsPadding(bars.only(WindowInsetsSides.Horizontal + WindowInsetsSides.Bottom))
            .padding(horizontal = 10.dp, vertical = if (roomy) 20.dp else 8.dp)
            .widthIn(max = if (roomy) 620.dp else 480.dp).fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        color = colors.surface,
        border = BorderStroke(1.dp, colors.outline),
    ) {
        Row(Modifier.height(if (roomy) 76.dp else 68.dp).padding(horizontal = 4.dp).selectableGroup(), verticalAlignment = Alignment.CenterVertically) {
            Section.entries.forEachIndexed { index, section ->
                if (index == 2) AddButton(canAdd, onAdd)
                Tab(section, index == current) { onSection(section) }
            }
        }
    }
}

@Composable
private fun AddButton(enabled: Boolean, onAdd: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    val touches = remember { MutableInteractionSource() }
    Surface(
        onClick = onAdd,
        interactionSource = touches,
        enabled = enabled,
        shape = RoundedCornerShape(16.dp),
        color = if (enabled) colors.primary else colors.surfaceVariant,
        modifier = Modifier.padding(horizontal = 4.dp).size(52.dp).yields(touches, to = 0.88f)
            .semantics { contentDescription = "Registrar movimiento" },
    ) {
        Box(contentAlignment = Alignment.Center) {
            Symbol(Icons.Plus, if (enabled) colors.onPrimary else colors.onSurfaceVariant, 24.dp)
        }
    }
}

@Composable
private fun RowScope.Tab(section: Section, selected: Boolean, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    val color by animateColorAsState(if (selected) colors.primary else colors.onSurfaceVariant)
    val mark = animateFloatAsState(if (selected) 1f else 0f, settle())
    // The places share the width of the phone, whatever the size of its text.
    val scale = LocalDensity.current.fontScale
    Column(
        Modifier.weight(1f).fillMaxHeight().clip(ControlShape)
            .selectable(selected = selected, role = Role.Tab, onClick = onClick),
        Arrangement.Center,
        Alignment.CenterHorizontally,
    ) {
        Box(
            // The mark opens from its center.
            Modifier.size(52.dp, 28.dp).drawBehind {
                val width = size.width * (0.5f + mark.value / 2)
                drawRoundRect(
                    colors.primary, Offset((size.width - width) / 2, 0f), Size(width, size.height), CornerRadius(size.height / 2),
                    alpha = (0.14f * mark.value).coerceIn(0f, 1f),
                )
            },
            Alignment.Center,
        ) { Symbol(section.icons.run { if (selected) second else first }, color) }
        Text(
            section.label,
            color = color,
            // On a narrow phone, «Movimientos» is smaller instead of losing its end.
            autoSize = TextAutoSize.StepBased(8.sp / maxOf(1f, scale / 1.1f), 11.sp / maxOf(1f, scale / 1.1f), 0.5.sp),
            lineHeight = 16.sp / maxOf(1f, scale / 1.1f),
            maxLines = 1,
            softWrap = false,
        )
    }
}
