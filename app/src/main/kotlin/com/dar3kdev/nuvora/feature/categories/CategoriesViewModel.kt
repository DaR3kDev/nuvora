package com.dar3kdev.nuvora.feature.categories

import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FeatureViewModel
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.domain.CategoryInput

/** Saves and deletes categories. They are in the `Book`, so there is nothing to read. */
class CategoriesViewModel(link: AppLink) : FeatureViewModel<Unit>(link, question = null) {
    fun save(record: Record, input: CategoryInput, onSaved: () -> Unit) =
        change(if (record.isNew) "Categoría creada: ${input.name}" else "Categoría actualizada", onSaved) { save(record, input) }

    fun delete(id: String, onDeleted: () -> Unit) = change("Categoría eliminada", onDeleted) { deleteCategory(id) }
}
