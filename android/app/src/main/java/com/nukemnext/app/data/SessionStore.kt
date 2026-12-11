package com.nukemnext.app.data

import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.runBlocking

private val Context.dataStore by preferencesDataStore(name = "session")

data class Session(val token: String, val user: User)

/** The signed-in user, their token, and the Konami-style clearance, kept on the phone. */
class SessionStore(private val context: Context, scope: CoroutineScope) {
    private object Keys {
        val token = stringPreferencesKey("token")
        val userId = intPreferencesKey("user_id")
        val username = stringPreferencesKey("username")
        val admin = booleanPreferencesKey("admin")
        val clearance = booleanPreferencesKey("clearance")
        val dynamicColor = booleanPreferencesKey("dynamic_color")
    }

    private val initial = runBlocking { context.dataStore.data.first() }

    val session: StateFlow<Session?> = context.dataStore.data
        .map { it.toSession() }
        .stateIn(scope, SharingStarted.Eagerly, initial.toSession())

    val clearance: StateFlow<Boolean> = context.dataStore.data
        .map { it[Keys.clearance] == true }
        .stateIn(scope, SharingStarted.Eagerly, initial[Keys.clearance] == true)

    /** Material You wallpaper colors (Android 12+) instead of the Nukem palette. */
    val dynamicColor: StateFlow<Boolean> = context.dataStore.data
        .map { it[Keys.dynamicColor] ?: false }
        .stateIn(scope, SharingStarted.Eagerly, initial[Keys.dynamicColor] ?: false)

    suspend fun setDynamicColor(enabled: Boolean) {
        context.dataStore.edit { it[Keys.dynamicColor] = enabled }
    }

    fun currentToken(): String? = session.value?.token

    fun hasClearance(): Boolean = clearance.value

    suspend fun signIn(auth: AuthResponse) {
        context.dataStore.edit {
            it[Keys.token] = auth.token
            it[Keys.userId] = auth.user.id
            it[Keys.username] = auth.user.username
            it[Keys.admin] = auth.user.admin
        }
    }

    suspend fun replaceToken(token: String) {
        context.dataStore.edit { it[Keys.token] = token }
    }

    suspend fun signOut() {
        context.dataStore.edit {
            it.remove(Keys.token)
            it.remove(Keys.userId)
            it.remove(Keys.username)
            it.remove(Keys.admin)
        }
    }

    suspend fun grantClearance() {
        context.dataStore.edit { it[Keys.clearance] = true }
    }

    private fun Preferences.toSession(): Session? {
        val token = this[Keys.token] ?: return null
        val id = this[Keys.userId] ?: return null
        val username = this[Keys.username] ?: return null
        return Session(token, User(id, username, this[Keys.admin] == true))
    }
}
