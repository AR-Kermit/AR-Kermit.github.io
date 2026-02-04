import DefaultTheme from 'vitepress/theme'
import Layout from './Layout.vue'
import './style.css'

export default {
  ...DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('ParticleBackground', {
      template: '<div class="particle-bg" id="particles"></div>'
    })
  }
}
