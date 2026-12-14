import * as path from 'path'
import * as sass from 'sass'
import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone'
import {
  BarSeriesModule,
  CategoryAxisModule,
  LineSeriesModule,
  ModuleRegistry,
  NumberAxisModule,
} from 'ag-charts-community'
import './src/lib/api/util/http-params.extension'

setupZoneTestEnv()

ModuleRegistry.registerModules([BarSeriesModule, LineSeriesModule, CategoryAxisModule, NumberAxisModule])

if (!('ResizeObserver' in globalThis)) {
  class ResizeObserverStub {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  Object.defineProperty(globalThis, 'ResizeObserver', {value: ResizeObserverStub, writable: true})
}

if (!Element.prototype.scrollTo) {
  Element.prototype.scrollTo = function scrollTo(): void {}
}

// AG Charts builds Path2D objects for its shapes; jsdom does not implement the class
if (!('Path2D' in globalThis)) {
  class Path2DStub {
    constructor() {
      return new Proxy({}, {get: () => () => undefined, set: () => true})
    }
  }
  Object.defineProperty(globalThis, 'Path2D', {value: Path2DStub, writable: true})
}

// jsdom returns null from getContext without the canvas package; AG Charts needs a 2D context to build a chart
const canvasContextStub: Record<PropertyKey, unknown> = {measureText: () => ({width: 0, height: 0})}
HTMLCanvasElement.prototype.getContext = (() => new Proxy(canvasContextStub, {
  get: (target, property) => Reflect.has(target, property) ? Reflect.get(target, property) : () => undefined,
  set: (target, property, value) => Reflect.set(target, property, value),
})) as unknown as HTMLCanvasElement['getContext']

const globalStylesheet = sass.compile(path.resolve(__dirname, 'src/styles.scss'), {
  loadPaths: ['node_modules', 'src'],
  quietDeps: true,
  logger: sass.Logger.silent,
})
const globalStyleElement = document.createElement('style')
globalStyleElement.textContent = globalStylesheet.css
document.head.appendChild(globalStyleElement)
