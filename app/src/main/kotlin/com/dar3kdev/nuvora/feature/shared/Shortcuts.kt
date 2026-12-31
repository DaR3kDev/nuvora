package com.dar3kdev.nuvora.feature.shared

import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.platform.Shortcut

val Shortcut.icon: Int
    get() = when (this) {
        Shortcut.Budgets -> Icons.Budget
        Shortcut.Debts -> Icons.Debt
        Shortcut.Recurring -> Icons.Repeat
        Shortcut.Transfer -> Icons.Exchange
        Shortcut.Salary -> Icons.Salary
        Shortcut.Compare -> Icons.Compare
        Shortcut.Categories -> Icons.Category
        Shortcut.Search -> Icons.Search
    }
