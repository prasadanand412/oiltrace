import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import "leaflet/dist/leaflet.css";
import "./index.css";
import "./field-design.css";
import App from "./App.jsx";
import { ThemeProvider } from "./store/ThemeContext";
import { AuthProvider } from "./store/AuthContext";
import { InvestigationProvider } from "./store/InvestigationContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <InvestigationProvider>
            <App />
          </InvestigationProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
    {import.meta.env.PROD && <Analytics />}
  </StrictMode>,
);
