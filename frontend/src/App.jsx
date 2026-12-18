import AppRoutes from "./Routes";
import useUIStore from "./store/useUIStore";

function App() {
  useUIStore((state) => state.theme);

  return <AppRoutes />;
}

export default App;
