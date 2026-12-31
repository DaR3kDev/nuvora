package com.dar3kdev.nuvora

import com.dar3kdev.nuvora.data.ApiException
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.Streak
import com.dar3kdev.nuvora.domain.User
import com.dar3kdev.nuvora.domain.rules.amounts
import com.dar3kdev.nuvora.notices.Notice
import com.dar3kdev.nuvora.notices.budgetNotices
import com.dar3kdev.nuvora.notices.dailyNotices
import com.dar3kdev.nuvora.notices.inOrder
import com.dar3kdev.nuvora.notices.monthEndNotices
import com.dar3kdev.nuvora.notices.paymentNotices
import com.dar3kdev.nuvora.widgets.Board
import com.dar3kdev.nuvora.widgets.Topic
import com.dar3kdev.nuvora.widgets.WidgetContent
import com.dar3kdev.nuvora.widgets.WidgetSettings
import com.dar3kdev.nuvora.widgets.WidgetWriter
import com.dar3kdev.nuvora.widgets.covered
import com.dar3kdev.nuvora.widgets.signedOut
import com.dar3kdev.nuvora.widgets.turnedOff
import java.time.LocalDate
import java.time.LocalDateTime

/**
 * Keeps up to date what is seen of Nuvora out of it: its notices and its widgets. It runs with the
 * app, when it opens and after every change. Nothing wakes the phone up to ask the server.
 */
class Outside(private val app: NuvoraApp) {
    suspend fun update(state: State) {
        if (!state.signedIn) {
            app.notifier.schedule(emptyList())
            show { signedOut(it) }
            return
        }
        val user = state.user ?: return
        val book = state.book ?: return
        val month = Month.of(LocalDate.now(), user.monthStart ?: 1)
        if (!state.loading) plan(user, book, month, state)
        draw(user, book, month, isFresh = !state.loading && !state.offline)
    }

    /** What the server answered a moment ago, or what it answers now. */
    private suspend fun <T : Any> ask(question: Question<T>): T = app.answers.get(question)

    private suspend fun plan(user: User, book: Book, month: Month, state: State) {
        val wanted = app.reminders.now.value?.takeIf { it.userId == user.id } ?: return app.notifier.schedule(emptyList())
        val now = LocalDateTime.now()
        val today = "${now.toLocalDate()}"
        val notices = mutableListOf<Notice>()
        try {
            if (wanted.daily != null) {
                val streak = ask(Questions.streak(today))
                val waits = state.waiting.any { it.date == today && it.problem == null }
                val done = if (waits && !streak.today) Streak(streak.days + 1, today = true) else streak
                notices += dailyNotices(wanted.daily, wanted.times, done, now)
            }
            if (wanted.payments) {
                notices += paymentNotices(ask(Questions.recurring), ask(Questions.debts), book.accounts, today)
            }
            if (wanted.budgets) {
                val (about, told) = budgetNotices(ask(Questions.budgets(month)), month, app.toldBudgets.now.value, now)
                if (told != app.toldBudgets.now.value) app.toldBudgets.set(told)
                notices += about
            }
        } catch (_: ApiException) {
            // The ones that were waiting are still good.
            return
        }
        if (wanted.monthEnd) notices += monthEndNotices(month)
        app.notifier.schedule(inOrder(notices, now))
    }

    private suspend fun draw(user: User, book: Book, month: Month, isFresh: Boolean) {
        val settings = app.widgets.now.value?.takeIf { it.userId == user.id } ?: WidgetSettings(user.id)
        val hides = app.preferences.now.value.hideAmounts
        val before = app.board.now.value
        val writer = WidgetWriter(LocalDateTime.now(), amounts(hides))
        show { topic ->
            when {
                topic !in settings.shown -> turnedOff(topic)
                isFresh -> try {
                    writer.write(topic, book, month, settings)
                } catch (_: ApiException) {
                    null
                }
                else -> null
            } ?: before.contents[topic]?.takeUnless { hides && !before.hidden } ?: covered(topic)
        }
    }

    private suspend fun WidgetWriter.write(topic: Topic, book: Book, month: Month, settings: WidgetSettings): WidgetContent {
        suspend fun summary() = if (book.month == month) book.summary else ask(Questions.summary(month))
        return when (topic) {
            Topic.Balance -> balance(book.summary, book.pockets)
            Topic.Payments -> payments(ask(Questions.recurring), ask(Questions.debts), book.accounts)
            Topic.Salary -> salary(ask(Questions.salary(month)), month)
            Topic.Expenses -> {
                // The expenses are worth showing even if the budgets could not be read.
                val budgets = try {
                    ask(Questions.budgets(month))
                } catch (_: ApiException) {
                    emptyList()
                }
                expenses(summary(), budgets, month)
            }
            Topic.Goals -> goals(book.pockets)
            Topic.Favorites -> favorites(book.pockets, settings.favorites)
        }
    }

    private suspend fun show(content: suspend (Topic) -> WidgetContent) {
        val look = app.preferences.now.value
        val contents = buildMap { for (topic in Topic.entries) put(topic, content(topic)) }
        app.board.show(Board(look.accent, look.hideAmounts, contents))
    }
}
