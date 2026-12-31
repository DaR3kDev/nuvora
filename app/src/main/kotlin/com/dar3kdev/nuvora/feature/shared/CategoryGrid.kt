package com.dar3kdev.nuvora.feature.shared

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.design.ControlShape
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.Symbol
import com.dar3kdev.nuvora.design.categoryIcon
import com.dar3kdev.nuvora.domain.Category
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Transaction

/** The most used go first, unless the person prefers them by name. */
@Composable
fun categoriesFor(book: Book, type: MovementType, recent: List<Transaction> = book.transactions): List<Category> {
    val byName = LocalPreferences.current.categoriesByName
    // They do not change place while a form is open.
    return remember(type, byName) {
        val own = book.categories.filter { it.type == type }
        val uses = recent.groupingBy { it.categoryId }.eachCount()
        if (byName) own else own.sortedByDescending { uses[it.id] ?: 0 }
    }
}

@Composable
fun CategoryGrid(categories: List<Category>, chosen: String, onChoose: (String) -> Unit) {
    Column(Modifier.selectableGroup(), Arrangement.spacedBy(8.dp)) {
        Quiet("Categoría")
        for (row in categories.chunked(3)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                for (one in row) CategoryTile(one, one.id == chosen, Modifier.weight(1f)) { onChoose(one.id) }
                repeat(3 - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
private fun CategoryTile(category: Category, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Surface(
        shape = ControlShape,
        color = colors.surface,
        border = if (selected) BorderStroke(1.5.dp, colors.onSurface) else null,
        modifier = modifier.clip(ControlShape)
            .selectable(selected = selected, role = Role.RadioButton, onClick = onClick),
    ) {
        Column(
            Modifier.heightIn(min = 76.dp).padding(horizontal = 6.dp, vertical = 10.dp),
            Arrangement.spacedBy(6.dp, Alignment.CenterVertically),
            Alignment.CenterHorizontally,
        ) {
            Symbol(categoryIcon(category.icon), if (selected) colors.onSurface else colors.onSurfaceVariant)
            Text(
                category.name,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                textAlign = TextAlign.Center,
                style = MaterialTheme.typography.bodyMedium,
            )
        }
    }
}
