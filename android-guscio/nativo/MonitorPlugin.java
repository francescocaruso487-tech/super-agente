package it.superagente.studio;

import android.app.ActivityManager;
import android.app.AppOpsManager;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Environment;
import android.os.PowerManager;
import android.os.Process;
import android.os.StatFs;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Monitor del telefono (idee da Good Guardians), solo con permessi normali concessi dall'utente:
 * stato batteria (temperatura, tensione, salute), memoria, spazio, stato termico, tempo d'uso per app (accesso ai dati di utilizzo)
 * e registro delle notifiche (accesso alle notifiche). Niente esce dal telefono.
 */
@CapacitorPlugin(name = "Monitor")
public class MonitorPlugin extends Plugin {

    @PluginMethod
    public void stato(final PluginCall call) {
        Context c = getContext();
        JSObject r = new JSObject();
        Intent b = c.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        if (b != null) {
            int lv = b.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
            int sc = b.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
            r.put("livello", sc > 0 ? Math.round(100f * lv / sc) : -1);
            r.put("temp", b.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) / 10.0);
            r.put("mv", b.getIntExtra(BatteryManager.EXTRA_VOLTAGE, 0));
            r.put("salute", b.getIntExtra(BatteryManager.EXTRA_HEALTH, 0));
            r.put("carica", b.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0);
        }
        ActivityManager am = (ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE);
        if (am != null) {
            ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(mi);
            r.put("ramTot", mi.totalMem / 1048576L);
            r.put("ramLib", mi.availMem / 1048576L);
            r.put("ramBassa", mi.lowMemory);
        }
        try {
            StatFs sf = new StatFs(Environment.getDataDirectory().getPath());
            r.put("discoTot", sf.getTotalBytes() / 1048576L);
            r.put("discoLib", sf.getAvailableBytes() / 1048576L);
        } catch (Throwable e) { /* disco non leggibile */ }
        int termico = -1;
        if (Build.VERSION.SDK_INT >= 29) {
            PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
            if (pm != null) termico = pm.getCurrentThermalStatus();
        }
        r.put("termico", termico);
        call.resolve(r);
    }

    private boolean accessoUso() {
        Context c = getContext();
        AppOpsManager ops = (AppOpsManager) c.getSystemService(Context.APP_OPS_SERVICE);
        if (ops == null) return false;
        int mode;
        if (Build.VERSION.SDK_INT >= 29) mode = ops.unsafeCheckOpNoThrow("android:get_usage_stats", Process.myUid(), c.getPackageName());
        else mode = ops.checkOpNoThrow("android:get_usage_stats", Process.myUid(), c.getPackageName());
        return mode == AppOpsManager.MODE_ALLOWED;
    }

    @PluginMethod
    public void accessi(final PluginCall call) {
        JSObject r = new JSObject();
        r.put("uso", accessoUso());
        boolean noti = false;
        try { noti = NotificationManagerCompat.getEnabledListenerPackages(getContext()).contains(getContext().getPackageName()); } catch (Throwable e) { /* non leggibile */ }
        r.put("notifiche", noti);
        call.resolve(r);
    }

    private void apriImpostazione(String azione) {
        Intent i = new Intent(azione);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
    }

    @PluginMethod
    public void apriAccessoUso(final PluginCall call) {
        try { apriImpostazione(Settings.ACTION_USAGE_ACCESS_SETTINGS); call.resolve(); } catch (Throwable e) { call.reject("Non riesco ad aprire le impostazioni"); }
    }

    @PluginMethod
    public void apriAccessoNotifiche(final PluginCall call) {
        try { apriImpostazione("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS"); call.resolve(); } catch (Throwable e) { call.reject("Non riesco ad aprire le impostazioni"); }
    }

    @PluginMethod
    public void usoApp(final PluginCall call) {
        if (!accessoUso()) { call.reject("Serve l'accesso ai dati di utilizzo"); return; }
        int giorni = call.getInt("giorni", 1);
        Context c = getContext();
        UsageStatsManager usm = (UsageStatsManager) c.getSystemService(Context.USAGE_STATS_SERVICE);
        long fine = System.currentTimeMillis(), inizio = fine - giorni * 86400000L;
        List<UsageStats> L = usm.queryUsageStats(UsageStatsManager.INTERVAL_BEST, inizio, fine);
        Map<String, Long> tot = new HashMap<>();
        if (L != null) for (UsageStats u : L) {
            long t = u.getTotalTimeInForeground();
            if (t > 0) tot.put(u.getPackageName(), (tot.containsKey(u.getPackageName()) ? tot.get(u.getPackageName()) : 0L) + t);
        }
        List<Map.Entry<String, Long>> E = new ArrayList<>(tot.entrySet());
        Collections.sort(E, (a, b) -> Long.compare(b.getValue(), a.getValue()));
        PackageManager pm = c.getPackageManager();
        JSArray out = new JSArray();
        for (int i = 0; i < E.size() && i < 15; i++) {
            String p = E.get(i).getKey();
            String nome = p;
            try { nome = String.valueOf(pm.getApplicationLabel(pm.getApplicationInfo(p, 0))); } catch (Throwable e) { /* resta il nome del pacchetto */ }
            JSObject o = new JSObject();
            o.put("pkg", p);
            o.put("nome", nome);
            o.put("min", E.get(i).getValue() / 60000L);
            out.put(o);
        }
        JSObject r = new JSObject();
        r.put("app", out);
        call.resolve(r);
    }

    private SharedPreferences prefs() { return getContext().getSharedPreferences("notilog", Context.MODE_PRIVATE); }

    @PluginMethod
    public void notifLeggi(final PluginCall call) {
        JSObject r = new JSObject();
        try { r.put("log", new JSArray(prefs().getString("log", "[]"))); } catch (Throwable e) { r.put("log", new JSArray()); }
        r.put("titoli", prefs().getBoolean("titoli", false));
        call.resolve(r);
    }

    @PluginMethod
    public void notifAzzera(final PluginCall call) {
        prefs().edit().remove("log").apply();
        call.resolve();
    }

    @PluginMethod
    public void notifTitoli(final PluginCall call) {
        prefs().edit().putBoolean("titoli", Boolean.TRUE.equals(call.getBoolean("on", false))).apply();
        call.resolve();
    }
}
