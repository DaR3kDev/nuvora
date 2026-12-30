package com.dar3kdev.nuvora.ui

import com.dar3kdev.nuvora.R

// Written by `android-app/icons.mjs`: change it there.

object Icons {
    val Transactions = R.drawable.ic_list_details
    val Search = R.drawable.ic_search
    val Back = R.drawable.ic_arrow_left
    val Before = R.drawable.ic_chevron_left
    val After = R.drawable.ic_chevron_right
    val Plus = R.drawable.ic_plus
    val Minus = R.drawable.ic_minus
    val Exchange = R.drawable.ic_arrows_exchange
    val Edit = R.drawable.ic_pencil
    val Trash = R.drawable.ic_trash
    val Calendar = R.drawable.ic_calendar
    val Home = R.drawable.ic_home
    val Pocket = R.drawable.ic_pig_money
    val Wallet = R.drawable.ic_wallet
    val Cash = R.drawable.ic_cash
    val Bank = R.drawable.ic_building_bank
    val Card = R.drawable.ic_credit_card
    val Savings = R.drawable.ic_pig_money
    val Signout = R.drawable.ic_logout
}

private val categories = mapOf(
    "home" to R.drawable.ic_home,
    "bills" to R.drawable.ic_receipt,
    "cart" to R.drawable.ic_shopping_cart,
    "food" to R.drawable.ic_tools_kitchen_2,
    "transport" to R.drawable.ic_bus,
    "health" to R.drawable.ic_first_aid_kit,
    "clothes" to R.drawable.ic_shirt,
    "pets" to R.drawable.ic_paw,
    "fun" to R.drawable.ic_device_gamepad_2,
    "other" to R.drawable.ic_tag,
    "power" to R.drawable.ic_bolt,
    "water" to R.drawable.ic_droplet,
    "internet" to R.drawable.ic_wifi,
    "phone" to R.drawable.ic_device_mobile,
    "rent" to R.drawable.ic_key,
    "repairs" to R.drawable.ic_tools,
    "furniture" to R.drawable.ic_sofa,
    "laundry" to R.drawable.ic_wash_machine,
    "plants" to R.drawable.ic_plant,
    "coffee" to R.drawable.ic_coffee,
    "snacks" to R.drawable.ic_pizza,
    "bread" to R.drawable.ic_bread,
    "drinks" to R.drawable.ic_beer,
    "sweets" to R.drawable.ic_ice_cream,
    "car" to R.drawable.ic_car,
    "motorbike" to R.drawable.ic_motorbike,
    "bike" to R.drawable.ic_bike,
    "fuel" to R.drawable.ic_gas_station,
    "parking" to R.drawable.ic_parking,
    "travel" to R.drawable.ic_plane,
    "hotel" to R.drawable.ic_bed,
    "beach" to R.drawable.ic_beach,
    "medicine" to R.drawable.ic_pill,
    "dentist" to R.drawable.ic_dental,
    "glasses" to R.drawable.ic_eyeglass,
    "gym" to R.drawable.ic_barbell,
    "sports" to R.drawable.ic_ball_football,
    "beauty" to R.drawable.ic_scissors,
    "baby" to R.drawable.ic_baby_carriage,
    "love" to R.drawable.ic_heart,
    "friends" to R.drawable.ic_users,
    "gift" to R.drawable.ic_gift,
    "party" to R.drawable.ic_confetti,
    "donations" to R.drawable.ic_heart_handshake,
    "streaming" to R.drawable.ic_device_tv,
    "movies" to R.drawable.ic_movie,
    "music" to R.drawable.ic_music,
    "books" to R.drawable.ic_book,
    "photos" to R.drawable.ic_camera,
    "education" to R.drawable.ic_school,
    "tech" to R.drawable.ic_device_laptop,
    "jewelry" to R.drawable.ic_diamond,
    "subscriptions" to R.drawable.ic_repeat,
    "shipping" to R.drawable.ic_package,
    "work" to R.drawable.ic_briefcase,
    "savings" to R.drawable.ic_pig_money,
    "cash" to R.drawable.ic_cash,
    "investments" to R.drawable.ic_trending_up,
    "sales" to R.drawable.ic_building_store,
    "bank" to R.drawable.ic_building_bank,
    "card" to R.drawable.ic_credit_card,
    "taxes" to R.drawable.ic_receipt_tax,
    "insurance" to R.drawable.ic_umbrella,
    "fruit" to R.drawable.ic_apple,
    "meat" to R.drawable.ic_meat,
    "fish" to R.drawable.ic_fish,
    "milk" to R.drawable.ic_milk,
    "lunch" to R.drawable.ic_soup,
    "restaurant" to R.drawable.ic_chef_hat,
    "smoking" to R.drawable.ic_smoking,
    "train" to R.drawable.ic_train,
    "boat" to R.drawable.ic_ship,
    "luggage" to R.drawable.ic_luggage,
    "gas" to R.drawable.ic_flame,
    "trash" to R.drawable.ic_trash,
    "building" to R.drawable.ic_building,
    "appliances" to R.drawable.ic_fridge,
    "light" to R.drawable.ic_bulb,
    "paint" to R.drawable.ic_paint,
    "garden" to R.drawable.ic_flower,
    "dogs" to R.drawable.ic_dog,
    "cats" to R.drawable.ic_cat,
    "doctor" to R.drawable.ic_stethoscope,
    "vaccine" to R.drawable.ic_vaccine,
    "mind" to R.drawable.ic_brain,
    "perfume" to R.drawable.ic_perfume,
    "shoes" to R.drawable.ic_shoe,
    "watch" to R.drawable.ic_device_watch,
    "swimming" to R.drawable.ic_swimming,
    "running" to R.drawable.ic_run,
    "basketball" to R.drawable.ic_ball_basketball,
    "art" to R.drawable.ic_palette,
    "headphones" to R.drawable.ic_headphones,
    "tickets" to R.drawable.ic_ticket,
    "toys" to R.drawable.ic_horse_toy,
    "bets" to R.drawable.ic_dice_5,
    "supplies" to R.drawable.ic_backpack,
    "languages" to R.drawable.ic_language,
    "church" to R.drawable.ic_building_church,
    "christmas" to R.drawable.ic_christmas_tree,
    "legal" to R.drawable.ic_scale,
    "mail" to R.drawable.ic_mail,
    "farm" to R.drawable.ic_tractor,
    "wallet" to R.drawable.ic_wallet,
    "coins" to R.drawable.ic_coin,
)

/** One from a newer version of the app is not known here yet. */
fun categoryIcon(name: String): Int = categories[name] ?: R.drawable.ic_tag
