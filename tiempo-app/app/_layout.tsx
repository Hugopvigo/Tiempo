import "../global.css";
import { Platform } from "react-native";
import { Stack, router } from "expo-router";
import * as Notifications from "expo-notifications";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { useTheme } from "@/hooks/useTheme";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { screenBackground } from "@/constants/theme";
import { useState, Component, type ReactNode, type ErrorInfo, useEffect } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { configureAEMET } from "@/services/aemet";
import { useSettingsStore, backfillCityProvinces } from "@/stores/cityStore";
import { registerBackgroundFetch, unregisterBackgroundFetch } from "@/services/backgroundAlerts";
import {
  setupNotificationChannel,
  requestNotificationPermissions,
  cancelAllAlertNotifications,
  setBadgeCount,
} from "@/services/notifications";

// Registra el widget task handler para Android al nivel de módulo,
// antes de cualquier render, para que Android pueda dispararlo en frío.
if (Platform.OS === "android") {
  require("@/widgets/widgetTaskHandler");
}

class ErrorBoundary extends Component<{ children: ReactNode; isDark: boolean }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary:", error, info);
  }
  render() {
    if (this.state.hasError) {
      const bg = this.props.isDark ? screenBackground.dark : screenBackground.light;
      const fg = this.props.isDark ? "#FFFFFF" : "#1C1C1E";
      const sub = this.props.isDark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.55)";
      return (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: bg }}>
          <Text style={{ fontSize: 48, marginBottom: 8 }}>⚠️</Text>
          <Text style={{ fontSize: 18, fontWeight: "600", textAlign: "center", color: fg }}>Algo salió mal</Text>
          <Text style={{ fontSize: 14, marginTop: 8, textAlign: "center", color: sub }}>
            La app se ha recuperado del error
          </Text>
          <TouchableOpacity
            onPress={() => this.setState({ hasError: false })}
            style={{ marginTop: 16, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: "#007AFF", borderRadius: 20 }}
          >
            <Text style={{ color: "#FFF", fontWeight: "600" }}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function RootLayout() {
  const { isDark } = useTheme();
  const { settings } = useSettingsStore();

  useEffect(() => {
    if (settings.aemetApiKey) {
      configureAEMET(settings.aemetApiKey);
    }
  }, [settings.aemetApiKey]);

  // Las ciudades guardadas antes de la v4.6.2 no tienen provincia; sin ella los
  // avisos AEMET llegan de toda la comunidad (p. ej. nieve de la Sierra en Getafe).
  useEffect(() => {
    backfillCityProvinces().catch(() => {});
  }, []);

  // Asegura canal y tarea en background en un único punto al arrancar o cambiar el toggle;
  // evita llamadas duplicadas entre el layout raíz y HomeScreen.
  useEffect(() => {
    setupNotificationChannel().catch(() => {});
    if (settings.notifications.enabled) {
      requestNotificationPermissions()
        .then((granted) => {
          if (granted) return registerBackgroundFetch();
        })
        .catch(() => {});
    } else {
      unregisterBackgroundFetch().catch(() => {});
      cancelAllAlertNotifications().catch(() => {});
      setBadgeCount(0).catch(() => {});
    }
  }, [settings.notifications.enabled]);
  // Tocar una notificación abre lo que anuncia: el detalle del aviso o inicio.
  useEffect(() => {
    const open = (response: Notifications.NotificationResponse | null) => {
      const url = response?.notification.request.content.data?.url;
      if (typeof url === "string" && url.startsWith("/")) router.push(url as never);
    };
    // Arranque en frío desde la notificación.
    Notifications.getLastNotificationResponseAsync().then(open).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);

  const [queryClient] = useState(
    () =>
    new QueryClient({
      defaultOptions: {
        queries: {
          retry: 1,
          refetchOnWindowFocus: false,
          staleTime: 5 * 60 * 1000,
          gcTime: 30 * 60 * 1000,
        },
      },
    })
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider isDark={isDark}>
        <ErrorBoundary isDark={isDark}>
          <StatusBar style={isDark ? "light" : "dark"} translucent backgroundColor="transparent" />
          <Stack
          screenOptions={{
            headerShown: false,
            animation: "fade",
            animationDuration: 220,
            contentStyle: {
              backgroundColor: isDark ? screenBackground.dark : screenBackground.light,
            },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="search" />
          <Stack.Screen name="tides" />
          <Stack.Screen name="map" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="alert-detail" />
        </Stack>
        </ErrorBoundary>
      </ThemeProvider>
    </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
