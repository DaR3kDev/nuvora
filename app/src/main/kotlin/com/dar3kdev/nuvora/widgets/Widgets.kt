package com.dar3kdev.nuvora.widgets

import android.appwidget.AppWidgetManager
import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.appWidgetBackground
import androidx.glance.appwidget.lazy.LazyColumn
import androidx.glance.appwidget.lazy.items
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.semantics.contentDescription
import androidx.glance.semantics.semantics
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.dar3kdev.nuvora.NuvoraApp
import com.dar3kdev.nuvora.NuvoraBalanceProvider
import com.dar3kdev.nuvora.NuvoraExpensesProvider
import com.dar3kdev.nuvora.NuvoraFavoritesProvider
import com.dar3kdev.nuvora.NuvoraGoalsProvider
import com.dar3kdev.nuvora.NuvoraPaymentsProvider
import com.dar3kdev.nuvora.NuvoraSalaryProvider
import com.dar3kdev.nuvora.R
import com.dar3kdev.nuvora.data.PhoneFiles
import com.dar3kdev.nuvora.design.Accent
import com.dar3kdev.nuvora.design.colorsOf
import com.dar3kdev.nuvora.navigation.Kind
import com.dar3kdev.nuvora.navigation.Place
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.opening
import java.io.File
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json

private const val FILE = "board.json"

/** What the widgets show. It stays on the phone, to draw them after it turns on. */
class WidgetBoard(private val context: Context) {
    private val files = PhoneFiles(File(context.filesDir, "nuvora-widgets"))
    private val mutable = MutableStateFlow(read())
    val now = mutable.asStateFlow()

    private fun read(): Board = try {
        files.read(FILE)?.let { Json.decodeFromString<Board>(it) }
    } catch (_: IllegalArgumentException) {
        null
    } ?: Board(Accent.Violet, hidden = false, emptyMap())

    /** Draws them again only when something changes. */
    suspend fun show(board: Board) {
        if (board == mutable.value) return
        mutable.value = board
        // To the end: the next time there would be nothing new to draw.
        withContext(NonCancellable) {
            withContext(Dispatchers.IO) {
                try {
                    files.write(FILE, Json.encodeToString(board))
                } catch (_: IOException) {
                    // Without space they are drawn until the phone turns off.
                }
            }
            NuvoraWidget().updateAll(context)
        }
    }
}

/** One for all: which one it is depends on who receives it. */
class NuvoraWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val number = GlanceAppWidgetManager(context).getAppWidgetId(id)
        val receiver = AppWidgetManager.getInstance(context).getAppWidgetInfo(number)?.provider?.className
        val board = (context.applicationContext as NuvoraApp).board
        provideContent {
            val now by board.now.collectAsState()
            val topic = topics[receiver]
            if (topic == null) Actions(now.accent) else Content(now.contents[topic] ?: covered(topic), now.accent)
        }
    }
}

abstract class NuvoraReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget = NuvoraWidget()
}

private val topics = mapOf(
    NuvoraBalanceProvider::class.java.name to Topic.Balance,
    NuvoraPaymentsProvider::class.java.name to Topic.Payments,
    NuvoraSalaryProvider::class.java.name to Topic.Salary,
    NuvoraExpensesProvider::class.java.name to Topic.Expenses,
    NuvoraGoalsProvider::class.java.name to Topic.Goals,
    NuvoraFavoritesProvider::class.java.name to Topic.Favorites,
)

/** Always dark, over any wallpaper. The preview in the app uses them too. */
object WidgetColors {
    val surface = Color(0xFF1C1C20)
    val track = Color(0xFF38383F)
    val text = Color(0xFFEFEEF2)
    val secondary = Color(0xFFA5A2AD)
    val warning = Color(0xFFFF8F72)
}

@Composable
private fun Written(text: String, size: TextUnit, color: Color, modifier: GlanceModifier = GlanceModifier, medium: Boolean = false, lines: Int = 1) =
    Text(
        text, modifier,
        TextStyle(ColorProvider(color), size, if (medium) FontWeight.Medium else FontWeight.Normal), maxLines = lines,
    )

@Composable
private fun GlanceModifier.opens(place: Place) = clickable(actionStartActivity(LocalContext.current.opening(place)))

/** Rounded also before Android 12, which could not cut the corners by itself. */
private fun GlanceModifier.painted(color: Color, shape: Int) =
    background(ImageProvider(shape), colorFilter = ColorFilter.tint(ColorProvider(color)))

@Composable
fun Content(content: WidgetContent, accent: Accent) {
    val (color, over) = colorsOf(accent, isDark = true)
    val empty = content.amount == null && content.lines.isEmpty()
    Column(
        GlanceModifier.fillMaxSize().appWidgetBackground().painted(WidgetColors.surface, R.drawable.widget_large)
            .padding(horizontal = 16.dp, vertical = 12.dp).opens(content.place),
    ) {
        Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Column(GlanceModifier.defaultWeight()) {
                Written(content.title, 14.sp, if (empty) WidgetColors.secondary else WidgetColors.text)
                Written(
                    content.note, if (empty) 16.sp else 12.sp, if (empty) WidgetColors.text else WidgetColors.secondary,
                    lines = if (empty) 3 else 1,
                )
            }
            if (content.canAdd) {
                Box(
                    GlanceModifier.size(48.dp).painted(color, R.drawable.widget_medium).opens(Place(screen = Screen.Movement()))
                        .semantics { contentDescription = "Anotar gasto" },
                    Alignment.Center,
                ) { Written("+", 24.sp, over) }
            }
        }
        if (content.amount != null) {
            Written(content.amount, if (content.amount.length > 13) 22.sp else 28.sp, WidgetColors.text, medium = true)
        }
        if (content.share != null) {
            Spacer(GlanceModifier.height(8.dp))
            Progress(content.share.part, color, GlanceModifier.height(8.dp))
            Written(content.share.text, 12.sp, WidgetColors.secondary, GlanceModifier.padding(top = 4.dp))
        }
        if (content.lines.isNotEmpty()) {
            LazyColumn(GlanceModifier.fillMaxSize().padding(top = 4.dp)) {
                items(content.lines) { Line(it, color) }
            }
        }
    }
}

@Composable
private fun Line(line: WidgetContent.Line, color: Color) {
    Column(GlanceModifier.fillMaxWidth().padding(top = 8.dp, bottom = 4.dp).opens(line.place)) {
        Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Written(line.name, 14.sp, WidgetColors.text, GlanceModifier.defaultWeight())
            Written(line.detail, 14.sp, WidgetColors.text, GlanceModifier.padding(start = 8.dp), medium = true)
        }
        if (line.part != null) {
            Spacer(GlanceModifier.height(4.dp))
            Progress(line.part, if (line.warns) WidgetColors.warning else color, GlanceModifier.height(4.dp))
        }
        if (line.hint != null) Written(line.hint, 12.sp, if (line.warns) WidgetColors.warning else WidgetColors.secondary)
    }
}

@Composable
private fun Progress(part: Float, color: Color, modifier: GlanceModifier) =
    LinearProgressIndicator(part, modifier.fillMaxWidth(), ColorProvider(color), ColorProvider(WidgetColors.track))

/** Two shortcuts to the form. They show no data, and the app still asks to unlock first. */
@Composable
fun Actions(accent: Accent) {
    val (color, over) = colorsOf(accent, isDark = true)
    Column(
        GlanceModifier.fillMaxSize().appWidgetBackground().painted(WidgetColors.surface, R.drawable.widget_large).padding(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Action("Anotar gasto", Kind.Expense, color, over)
        Spacer(GlanceModifier.height(8.dp))
        Action("Anotar ingreso", Kind.Income, WidgetColors.track, WidgetColors.text)
    }
}

@Composable
private fun Action(label: String, kind: Kind, color: Color, over: Color) {
    Box(
        GlanceModifier.fillMaxWidth().height(48.dp).painted(color, R.drawable.widget_small).opens(Place(screen = Screen.Movement(kind))),
        Alignment.Center,
    ) { Written(label, 15.sp, over, medium = true) }
}
