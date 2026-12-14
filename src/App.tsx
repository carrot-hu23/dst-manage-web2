import './App.css'
import VersionNotice from "./components/VersionNotice";

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-expect-error
import Routes from "./routes.jsx";

import {ThemeProvider2} from "./hooks/useTheme";
import {HashRouter} from "react-router";

import './locales/i18n'

function App() {


    return (
        <>
            <HashRouter>
                <ThemeProvider2>
                    <VersionNotice/>
                    <Routes/>
                </ThemeProvider2>
            </HashRouter>
        </>
    )
}

export default App
