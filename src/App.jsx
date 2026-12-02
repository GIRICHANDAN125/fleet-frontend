import AppRouter from "./router/AppRouter";
import { ToastProvider } from "./components/ui/ToastContext";
import { AuthProvider } from "./context/AuthContext";

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRouter />
      </ToastProvider>
    </AuthProvider>
  );
}
