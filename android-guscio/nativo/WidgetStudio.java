package it.superagente.studio;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget «Il tuo studio»: legge il riassunto che l'app scrive in CapacitorStorage (chiave widget_testo). Niente nomi di clienti. */
public class WidgetStudio extends AppWidgetProvider {
    /** Quante righe di riassunto mostra: i widget piccolo e largo cambiano solo questo numero. */
    protected int maxRighe() { return 5; }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        String titolo = "Super Agente", corpo = "Apri l'app per caricare le scadenze.";
        try {
            SharedPreferences sp = ctx.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
            String j = sp.getString("widget_testo", null);
            if (j != null) {
                JSONObject o = new JSONObject(j);
                titolo = o.optString("titolo", titolo);
                JSONArray r = o.optJSONArray("righe");
                StringBuilder sb = new StringBuilder();
                if (r != null) for (int i = 0; i < r.length() && i < maxRighe(); i++) { if (i > 0) sb.append("\n"); sb.append(r.getString(i)); }
                if (sb.length() > 0) corpo = sb.toString();
            }
        } catch (Exception e) { /* il widget resta con il testo di base */ }
        Intent apri = new Intent(ctx, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(ctx, 0, apri, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_studio);
            v.setTextViewText(R.id.w_titolo, titolo);
            v.setTextViewText(R.id.w_corpo, corpo);
            v.setOnClickPendingIntent(R.id.w_radice, pi);
            mgr.updateAppWidget(id, v);
        }
    }
}
