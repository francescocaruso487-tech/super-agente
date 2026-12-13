package it.superagente.studio;

import android.app.Notification;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Registro delle notifiche (idea da NotiStar). Parte solo se l'utente concede «Accesso alle notifiche».
 * Salva SOLO nel telefono: app, ora e (solo se l'utente lo accende) il titolo. Mai il testo del messaggio. Si tengono 7 giorni e al massimo 500 voci.
 */
public class NotiLog extends NotificationListenerService {
    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            if (sbn == null || getPackageName().equals(sbn.getPackageName())) return;
            SharedPreferences sp = getSharedPreferences("notilog", Context.MODE_PRIVATE);
            JSONArray vecchio = new JSONArray(sp.getString("log", "[]"));
            long ora = System.currentTimeMillis(), lim = ora - 7L * 86400000L;
            JSONArray nuovo = new JSONArray();
            int da = Math.max(0, vecchio.length() - 499);
            for (int i = da; i < vecchio.length(); i++) {
                JSONObject o = vecchio.getJSONObject(i);
                if (o.optLong("t", 0) > lim) nuovo.put(o);
            }
            String pkg = sbn.getPackageName();
            String nome = pkg;
            try {
                PackageManager pm = getPackageManager();
                nome = String.valueOf(pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)));
            } catch (Throwable e) { /* resta il pacchetto */ }
            JSONObject v = new JSONObject();
            v.put("t", ora);
            v.put("p", pkg);
            v.put("n", nome);
            if (sp.getBoolean("titoli", false)) {
                CharSequence ti = sbn.getNotification().extras.getCharSequence(Notification.EXTRA_TITLE);
                if (ti != null) v.put("ti", ti.toString().length() > 60 ? ti.toString().substring(0, 60) : ti.toString());
            }
            nuovo.put(v);
            sp.edit().putString("log", nuovo.toString()).apply();
        } catch (Throwable e) { /* il registro non deve mai far fermare il servizio */ }
    }
}
