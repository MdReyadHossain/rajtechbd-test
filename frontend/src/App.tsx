import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import Snackbars from './components/common/snackbar/Snackbars.tsx';
import userAuthRoutes from './routes/userAuthRoutes.tsx';
import cookieService from './services/cookie.service.ts';
import publicRoutes from './routes/publicRoutes.tsx';

const router = createBrowserRouter([
    ...publicRoutes,
    ...userAuthRoutes,
    {
        path: '/*',
        element: <p>No Page Found!!</p>,
    },
]);

function App() {
    // after super admin force login
    const PREFIX = 'user_info';
    if (window.name.substr(0, PREFIX.length) == PREFIX) {
        // Remove prefix and decode JSON
        const data = JSON.parse(window.name.substring(PREFIX.length));
        // Do what you need to do with the data here.
        console.log(data);
        if (data && data?.token) {
            cookieService.setCookie(import.meta.env.VITE_USER_ACCESS_TOKEN, data.token);
            window.name = '';
        }
    }

    return (
        <>
            <Snackbars />
            <RouterProvider router={router} />
        </>
    );
}

export default App;
