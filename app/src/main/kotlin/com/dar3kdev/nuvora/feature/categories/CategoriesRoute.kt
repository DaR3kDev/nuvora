package com.dar3kdev.nuvora.feature.categories

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.rememberViewModelStoreOwner
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.feature.shared.ask
import com.dar3kdev.nuvora.feature.shared.form
import com.dar3kdev.nuvora.navigation.Navigator
import com.dar3kdev.nuvora.navigation.Screen

/** Joins the form of a category with its ViewModel, which lasts as long as it is open. */
@Composable
fun CategoriesRoute(screen: Screen, key: Int, app: NuvoraViewModel, book: Book, now: Month, navigator: Navigator) {
    val back: () -> Unit = { navigator.close(key) }
    if (screen !is Screen.CategoryEditor) {
        CategoriesScreen(book.categories, navigator::open, back)
        return
    }
    val model = viewModel(rememberViewModelStoreOwner()) { CategoriesViewModel(app.link) }
    val state by model.state.collectAsStateWithLifecycle()
    CategoryEditor(
        book.categories.find { it.id == screen.id }, app.ask(Questions.salary(now)).value?.plan?.parts.orEmpty(), state.form,
        onSave = { record, input -> model.save(record, input, back) },
        onDelete = { model.delete(it, back) },
        onBack = back,
    )
}
