/**
 * A tiny helper to build the screens without a framework:
 *   h('button', { class: 'btn', onclick: go }, 'Entrer')
 * Attributes starting with "on" become listeners; null, false and undefined
 * children are skipped; strings become text (never HTML).
 */
export function h(tag, attributes = {}, ...children) {
  const element = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes ?? {})) {
    if (value === null || value === undefined || value === false) continue
    if (name.startsWith('on') && typeof value === 'function') element.addEventListener(name.slice(2), value)
    else if (name === 'class') element.className = value
    else if (value === true) element.setAttribute(name, '')
    else element.setAttribute(name, String(value))
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue
    element.append(child instanceof Node ? child : String(child))
  }
  return element
}
