package com.nukemnext.app

import android.app.Application
import coil3.ImageLoader
import coil3.PlatformContext
import coil3.SingletonImageLoader
import coil3.network.okhttp.OkHttpNetworkFetcherFactory
import coil3.request.crossfade
import com.nukemnext.app.data.CartRepository
import com.nukemnext.app.data.NukemApi
import com.nukemnext.app.data.SessionStore
import com.nukemnext.app.data.UnlockedAchievement
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.Dispatchers
import okhttp3.OkHttpClient
import java.util.concurrent.TimeUnit

/** Holds the app-wide objects. Small enough that a DI framework isn't worth it. */
class NukemApplication : Application(), SingletonImageLoader.Factory {
    val appScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)

    val httpClient: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build()
    }
    val session by lazy { SessionStore(this, appScope) }
    val cart by lazy { CartRepository(this, appScope) }
    /** Achievements unlocked by the last order, shown once by the app shell. */
    val announcements = MutableStateFlow<List<UnlockedAchievement>>(emptyList())

    val api by lazy { NukemApi(BuildConfig.API_BASE_URL, httpClient, session) }

    override fun newImageLoader(context: PlatformContext): ImageLoader =
        ImageLoader.Builder(context)
            .components { add(OkHttpNetworkFetcherFactory(callFactory = { httpClient })) }
            .crossfade(true)
            .build()
}
