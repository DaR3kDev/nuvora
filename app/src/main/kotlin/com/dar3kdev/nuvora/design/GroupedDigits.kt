package com.dar3kdev.nuvora.design

import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.input.OffsetMapping
import androidx.compose.ui.text.input.TransformedText
import androidx.compose.ui.text.input.VisualTransformation
import com.dar3kdev.nuvora.domain.rules.groupDigits

/** Shows "35000" as "35.000" while it is written, with the cursor where it was. */
object GroupedDigits : VisualTransformation {
    override fun filter(text: AnnotatedString): TransformedText {
        val digits = text.text
        val shown = groupDigits(digits)
        val mapping = object : OffsetMapping {
            override fun originalToTransformed(offset: Int): Int {
                val after = digits.length - offset
                // The dots that go after the cursor.
                return shown.length - after - (if (after > 0) (after - 1) / 3 else 0)
            }

            override fun transformedToOriginal(offset: Int) = shown.take(offset).count(Char::isDigit)
        }
        return TransformedText(AnnotatedString(shown), mapping)
    }
}
