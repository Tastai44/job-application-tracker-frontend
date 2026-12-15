import { type createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

interface AppProps {
  router: ReturnType<typeof createBrowserRouter>;
}

export function App({ router }: AppProps) {
  return <RouterProvider router={router} />;
}
