package it.superagente.studio;

import androidx.annotation.NonNull;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.genai.common.DownloadCallback;
import com.google.mlkit.genai.common.FeatureStatus;
import com.google.mlkit.genai.common.GenAiException;
import com.google.mlkit.genai.prompt.GenerateContentRequest;
import com.google.mlkit.genai.prompt.GenerateContentResponse;
import com.google.mlkit.genai.prompt.Generation;
import com.google.mlkit.genai.prompt.TextPart;
import com.google.mlkit.genai.prompt.java.GenerativeModelFutures;

/** Gemini Nano sul telefono (AICore / ML Kit GenAI Prompt API). Tutto resta sul dispositivo. Tre chiamate: stato, scarica, genera. */
@CapacitorPlugin(name = "GeminiNano")
public class GeminiNanoPlugin extends Plugin {
    private GenerativeModelFutures modello;

    private synchronized GenerativeModelFutures m() {
        if (modello == null) modello = GenerativeModelFutures.from(Generation.INSTANCE.getClient());
        return modello;
    }

    private static String nome(int s) {
        if (s == FeatureStatus.AVAILABLE) return "disponibile";
        if (s == FeatureStatus.DOWNLOADABLE) return "da_scaricare";
        if (s == FeatureStatus.DOWNLOADING) return "in_scarico";
        return "non_supportato";
    }

    /** Racconta l'errore con tutta la catena di cause (il messaggio da solo può essere vuoto) e, se c'è, il codice di errore di AICore. */
    private static String spiega(Throwable e) {
        StringBuilder sb = new StringBuilder();
        int n = 0;
        for (Throwable t = e; t != null && n < 4; t = t.getCause(), n++) {
            if (n > 0) sb.append(" <- ");
            sb.append(t.getClass().getSimpleName());
            if (t.getMessage() != null) sb.append(": ").append(t.getMessage());
            try {
                Object c = t.getClass().getMethod("getErrorCode").invoke(t);
                sb.append(" [codice ").append(c).append("]");
            } catch (Throwable x) { /* non è un errore di AICore */ }
        }
        return sb.toString();
    }

    @PluginMethod
    public void stato(final PluginCall call) {
        new Thread(() -> {
            JSObject r = new JSObject();
            try {
                int s = m().checkStatus().get();
                r.put("stato", nome(s));
            } catch (Throwable e) {
                r.put("stato", "errore");
                r.put("msg", spiega(e));
            }
            call.resolve(r);
        }).start();
    }

    @PluginMethod
    public void scarica(final PluginCall call) {
        try {
            m().download(new DownloadCallback() {
                @Override public void onDownloadStarted(long totale) {
                    JSObject o = new JSObject(); o.put("totale", totale); notifyListeners("scarico", o);
                }
                @Override public void onDownloadProgress(long scaricati) {
                    JSObject o = new JSObject(); o.put("scaricati", scaricati); notifyListeners("scarico", o);
                }
                @Override public void onDownloadCompleted() {
                    JSObject r = new JSObject(); r.put("ok", true); call.resolve(r);
                }
                @Override public void onDownloadFailed(@NonNull GenAiException e) {
                    call.reject("scarico non riuscito: " + spiega(e));
                }
            });
        } catch (Throwable e) {
            call.reject("scarico non riuscito: " + spiega(e));
        }
    }

    @PluginMethod
    public void genera(final PluginCall call) {
        final String prompt = call.getString("prompt", "");
        new Thread(() -> {
            try {
                GenerateContentRequest req = new GenerateContentRequest.Builder(new TextPart(prompt)).build();
                GenerateContentResponse resp = m().generateContent(req).get();
                JSObject r = new JSObject();
                r.put("testo", resp.getCandidates().get(0).getText());
                call.resolve(r);
            } catch (Throwable e) {
                call.reject("Gemini Nano non ha risposto: " + spiega(e));
            }
        }).start();
    }
}
