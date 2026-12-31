import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import "./network.css";
import "./loader.css";
import "./motion.css";
import { NavigationProgress } from "./navigation-progress";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <NavigationProgress />
        {children}
      </body>
    </html>
  );
}
