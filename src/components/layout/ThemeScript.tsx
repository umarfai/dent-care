// Ставит тему до первой отрисовки, чтобы тёмный сайт не мигал белым.
// Пока посетитель не нажал кнопку, тема такая же, как в настройках его устройства.
const script = `try{var t=localStorage.getItem("theme");if(t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dark")}catch(e){}`

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />
}
