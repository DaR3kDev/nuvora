package com.dar3kdev.nuvora.feature

import androidx.activity.compose.setContent
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.State
import com.dar3kdev.nuvora.design.DayClock
import com.dar3kdev.nuvora.design.DaySchedule
import com.dar3kdev.nuvora.design.UnderSky
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.Summary
import com.dar3kdev.nuvora.domain.User
import com.dar3kdev.nuvora.feature.shared.NuvoraTheme
import com.dar3kdev.nuvora.feature.shared.WaitingActions
import com.dar3kdev.nuvora.navigation.Section
import org.junit.Assert.assertFalse
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The sections with everything in them moving, as on a phone: the other tests draw them still. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = android.app.Application::class)
class LivelySectionsTest : LivelyPhone() {
    private fun use(accounts: List<Account>, hour: Float) {
        val book = Book(Month("2026-12"), Summary(0, 0, accounts.size, 0, 0, emptyList()), emptyList(), emptyList(), emptyList(), accounts, emptyList())
        var state by mutableStateOf(State(signedIn = true, user = User("u", "Camila"), loading = true))
        activity.get().setContent {
            NuvoraTheme {
                UnderSky(DayClock(DaySchedule(), hour * 60), isDark = false) {
                    // Each one starts anew.
                    key(book) { Sections(state, rememberPagerState { Section.entries.size }, {}, {}, {}, WaitingActions({}, {})) }
                }
            }
        }
        pass(300)
        state = state.copy(book = book, loading = false)
        pass(500)
        val before = image.copy(image.config!!, false)
        repeat(4) { drag(0.9f, 0.6f, 0.1f, 0.6f) }
        assertFalse("Nothing moved", image.sameAs(before))
        drag(0.5f, 0.8f, 0.5f, 0.2f)
        drag(0.5f, 0.2f, 0.5f, 0.8f)
        drag(0.5f, 0.3f, 0.5f, 0.9f)
        // Long enough for all that the animals do.
        pass(6_000)
        state = state.copy(book = book.copy(accounts = accounts.dropLast(1)))
        pass(500)
        repeat(4) { drag(0.1f, 0.6f, 0.9f, 0.6f) }
    }

    private fun card(limit: Long?, balance: Long) = Account("c$limit$balance", "Visa", AccountType.Card, balance, 0, 0, false, creditLimit = limit)
    private val cash = Account("a1", "Efectivo", AccountType.Cash, 185_000, 0, 0, false)

    @Test
    fun `goes to the accounts, whatever they are`() {
        activity.setup()
        use(listOf(cash, card(3_000_000, -660_000), cash.copy(id = "a2", archived = true)), 11f)
        use(listOf(card(0, -5), card(100, -900), card(null, 40)), 22f)
        use(emptyList(), 18.4f)
    }
}
