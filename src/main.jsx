import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import Moderation from './ecrans/Moderation.jsx'
import './styles.css'
import { initInstallation } from './lib/appareil.js'

initInstallation()

const estModeration = window.location.hash.startsWith('#/moderation') || new URLSearchParams(window.location.search).has('mod')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>{estModeration ? <Moderation /> : <App />}</React.StrictMode>,
)
