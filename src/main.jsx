import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import Moderation from './ecrans/Moderation.jsx'
import './styles.css'

const estModeration = window.location.hash.startsWith('#/moderation')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>{estModeration ? <Moderation /> : <App />}</React.StrictMode>,
)
