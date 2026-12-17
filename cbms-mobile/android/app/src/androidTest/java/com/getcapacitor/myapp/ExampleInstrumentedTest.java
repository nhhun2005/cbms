package com.getcapacitor.myapp;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import android.content.Context;
import android.security.NetworkSecurityPolicy;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import com.getcapacitor.CapConfig;
import java.io.InputStream;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class ExampleInstrumentedTest {
    @Test
    public void bundledStaffAppUsesLocalOrigin() throws Exception {
        Context app = InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertEquals("vn.id.nhhun2005", app.getPackageName());
        CapConfig config = CapConfig.loadDefault(app);
        assertEquals("localhost:4200", config.getHostname());
        assertEquals("http", config.getAndroidScheme());
        try (InputStream index = app.getAssets().open("public/index.html")) {
            assertTrue(index.read() != -1);
        }
    }

    @Test
    public void cleartextIsRestrictedToLocalhost() {
        NetworkSecurityPolicy policy = NetworkSecurityPolicy.getInstance();
        assertTrue(policy.isCleartextTrafficPermitted("localhost"));
        assertFalse(policy.isCleartextTrafficPermitted("example.com"));
    }
}
