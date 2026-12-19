import { Provider } from 'react-redux';
import { CssBaseline } from 'convertupleads-theme';
import { ThemeProvider } from 'convertupleads-theme';
import store from './state/store.ts';
import ReactDOM from 'react-dom/client';
import '../src/assets/styles/globals.scss';
import App from './App.tsx';
import MainAppProvider from './MainAppProvider.tsx';
import './i18n';

ReactDOM.createRoot(document.getElementById('root')!).render(
    <>
        <ThemeProvider>
            <CssBaseline />
            <Provider store={store}>
                <MainAppProvider>
                    <App />
                </MainAppProvider>
            </Provider>
        </ThemeProvider>
    </>
);
