package com.dar3kdev.nuvora.ui

import androidx.annotation.DrawableRes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.PagerState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.State
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.MovementType
import kotlinx.coroutines.launch

enum class Section(val label: String, @DrawableRes val icon: Int) {
    Home("Inicio", Icons.Home),
    Movements("Movimientos", Icons.Transactions),
    Pockets("Cajitas", Icons.Pocket),
    Accounts("Cuentas", Icons.Wallet),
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
    Box(Modifier.fillMaxSize()) {
        HorizontalPager(pager, key = { it }) { page ->
            SectionList(state, onRefresh, onRetry = { onMonth(null) }) { book ->
                when (Section.entries[page]) {
                    Section.Home -> home(state, book, onOpen, onMonth, onHide, waiting, preferences, extras)
                    Section.Movements -> movements(state, book, onOpen, onMonth, waiting, filter) { filter = it }
                    Section.Pockets -> pockets(book, onOpen)
                    Section.Accounts -> accounts(book, onOpen)
                }
            }
        }
        Island(
            pager.targetPage,
            // Without an account there is nowhere to write a movement down.
            canAdd = state.book?.openAccounts?.isNotEmpty() == true,
            onSection = { scope.launch { pager.animateScrollToPage(it) } },
            onAdd = { onOpen(Screen.Movement()) },
            Modifier.align(Alignment.BottomCenter),
        )
    }
}

/** What the sections have in common: their margins, what went wrong and the wait for the first time. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SectionList(state: State, onRefresh: () -> Unit, onRetry: () -> Unit, content: LazyListScope.(Book) -> Unit) {
    var pulled by remember { mutableStateOf(false) }
    if (!state.loading) LaunchedEffect(Unit) { pulled = false }
    PullToRefreshBox(
        isRefreshing = pulled && state.loading,
        onRefresh = {
            pulled = true
            onRefresh()
        },
        Modifier.fillMaxSize().statusBarsPadding(),
    ) {
        LazyColumn(
            Modifier.fillMaxSize().navigationBarsPadding(),
            // The island covers the end of the screen.
            contentPadding = PaddingValues(start = Margin, end = Margin, top = 12.dp, bottom = 112.dp),
            verticalArrangement = Arrangement.spacedBy(24.dp),
        ) {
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
                item("loading") {
                    Box(Modifier.fillMaxWidth().padding(top = 160.dp), Alignment.Center) {
                        CircularProgressIndicator(Modifier.semantics { contentDescription = "Cargando" })
                    }
                }
            }
        }
    }
}

/** Over the end of the screen: the sections and, between them, the most frequent task. */
@Composable
private fun Island(
    current: Int,
    canAdd: Boolean,
    onSection: (Int) -> Unit,
    onAdd: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = MaterialTheme.colorScheme
    Surface(
        modifier.navigationBarsPadding().padding(horizontal = 10.dp, vertical = 8.dp).widthIn(max = 480.dp).fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        color = colors.surface,
        border = BorderStroke(1.dp, colors.outline),
    ) {
        Row(Modifier.height(68.dp).padding(horizontal = 4.dp).selectableGroup(), verticalAlignment = Alignment.CenterVertically) {
            Section.entries.forEachIndexed { index, section ->
                if (index == 2) AddButton(canAdd, onAdd)
                Tab(section, index == current) { onSection(index) }
            }
        }
    }
}

@Composable
private fun AddButton(enabled: Boolean, onAdd: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Surface(
        onClick = onAdd,
        enabled = enabled,
        shape = RoundedCornerShape(16.dp),
        color = if (enabled) colors.primary else colors.surfaceVariant,
        modifier = Modifier.padding(horizontal = 4.dp).size(52.dp)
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
    val color = if (selected) colors.primary else colors.onSurfaceVariant
    // The places share the width of the phone, whatever the size of its text.
    val scale = LocalDensity.current.fontScale
    Column(
        Modifier.weight(1f).fillMaxHeight().clip(ControlShape)
            .selectable(selected = selected, role = Role.Tab, onClick = onClick),
        Arrangement.Center,
        Alignment.CenterHorizontally,
    ) {
        Box(
            Modifier.size(52.dp, 28.dp).clip(RoundedCornerShape(14.dp))
                .background(if (selected) colors.primary.copy(alpha = 0.14f) else colors.surface),
            Alignment.Center,
        ) { Symbol(section.icon, color) }
        Text(
            section.label,
            color = color,
            fontSize = 11.sp / maxOf(1f, scale / 1.1f),
            lineHeight = 16.sp / maxOf(1f, scale / 1.1f),
            maxLines = 1,
            softWrap = false,
        )
    }
}

/** The name of a section and, at its side, what can be done in it. */
@Composable
fun SectionHeader(title: String, action: @Composable () -> Unit = {}) {
    Row(Modifier.fillMaxWidth().heightIn(min = 48.dp), verticalAlignment = Alignment.CenterVertically) {
        PageTitle(title, Modifier.weight(1f))
        action()
    }
}
