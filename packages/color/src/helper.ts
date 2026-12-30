import { IColor, IObject, IRGBA } from '@leafer-ui/interface'
import { isObject, isString, isUndefined } from '@leafer-ui/draw'

import { colorNames } from './colors'



const int = parseInt, float = parseFloat, { round } = Math


let cache: IObject = {}, totalCache = 0

export function colorToRGBA(color: IColor, opacity?: number): IRGBA {

    let RGBA: IRGBA
    let useOpacity = !isUndefined(opacity) && opacity < 1

    if (isString(color)) {

        const cacheColor = cache[color]

        if (cacheColor) {

            RGBA = { ...cacheColor }

        } else {

            switch (color[0]) {
                case '#':
                    RGBA = hexToRGBA(color)
                    break
                case 'R':
                case 'r':
                case 'H':
                case 'h':
                    RGBA = funcToRGBA(color)
                    break
            }

            if (!RGBA) {
                const value = colorNames[color.toLowerCase()]
                if (value) RGBA = hexToRGBA('#' + value)
            }

            if (RGBA) {
                totalCache++
                if (totalCache > 10000) cache = {}, totalCache = 0
                cache[color] = { ...RGBA }
            }
        }

    } else if (isObject(color)) {

        if (isUndefined(color.a)) color.a = 1
        if (useOpacity) color = { ...color }

        RGBA = color as IRGBA

    }

    if (!RGBA) RGBA = { r: 255, g: 255, b: 255, a: 1 }
    if (useOpacity) RGBA.a *= opacity

    return RGBA
}


function hexToRGBA(color: string): IRGBA {
    let r, g, b, a = 1
    switch (color.length) {
        case 9: // #FF0000FF
            r = int(color.slice(1, 3), 16)
            g = int(color.slice(3, 5), 16)
            b = int(color.slice(5, 7), 16)
            a = int(color.slice(7, 9), 16) / 255
            break
        case 7: // #FF0000
            r = int(color.slice(1, 3), 16)
            g = int(color.slice(3, 5), 16)
            b = int(color.slice(5, 7), 16)
            break
        case 5: // #F00F => #FF0000FF
            r = int(color[1] + color[1], 16)
            g = int(color[2] + color[2], 16)
            b = int(color[3] + color[3], 16)
            a = int(color[4] + color[4], 16) / 255
            break
        case 4: // #F00 => #FF0000
            r = int(color[1] + color[1], 16)
            g = int(color[2] + color[2], 16)
            b = int(color[3] + color[3], 16)
            break
        case 3: // #F0 => #F0F0F0 非标准
            r = g = b = int(color[1] + color[2], 16)
            break
        case 2: // #F => #FFFFFF 非标准
            r = g = b = int(color[1] + color[1], 16)
            break
    }

    return { r, g, b, a }
}


const funcMatch = /^(rgb|rgba|hsl|hsla)\(([^()]*)\)\s*$/i

// 解析 rgb()/rgba()/hsl()/hsla()，支持逗号或空格分隔、斜杠 alpha、百分比通道与百分比 alpha
function funcToRGBA(color: string): IRGBA | undefined {
    const match = funcMatch.exec(color.trim())
    if (!match) return undefined

    const parts = match[2].trim().split(/\s*[,\/]\s*|\s+/).filter(part => part !== '')
    if (parts.length < 3 || parts.length > 4) return undefined

    const alpha = parts.length === 4 ? parseAlpha(parts[3]) : 1
    if (isNaN(alpha)) return undefined

    if (match[1][0].toLowerCase() === 'r') {
        const r = parseRGB(parts[0]), g = parseRGB(parts[1]), b = parseRGB(parts[2])
        if (isNaN(r) || isNaN(g) || isNaN(b)) return undefined
        return { r, g, b, a: alpha }
    }

    const h = parseFloat(parts[0]), s = parseFloat(parts[1]), l = parseFloat(parts[2])
    if (isNaN(h) || isNaN(s) || isNaN(l)) return undefined
    return hsla(((h % 360) + 360) % 360, s, l, alpha)
}

function parseRGB(value: string): number {
    const num = parseFloat(value)
    if (isNaN(num)) return NaN
    return round(clamp(value.endsWith('%') ? num * 2.55 : num, 0, 255))
}

function parseAlpha(value: string): number {
    const num = parseFloat(value)
    if (isNaN(num)) return NaN
    return clamp(value.endsWith('%') ? num / 100 : num, 0, 1)
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value))
}


const n1 = 1 / 6, n2 = 0.5, n3 = 2 / 3, n4 = 1 / 3

function hue(p: number, q: number, t: number) {
    if (t < 0) t++
    else if (t > 1) t--
    if (t < n1) return p + (q - p) * 6 * t
    if (t < n2) return q
    if (t < n3) return p + (q - p) * (n3 - t) * 6
    return p
}

function hsla(h: number, s: number, l: number, a = 1): IRGBA {
    let r, g, b
    h /= 360, s /= 100, l /= 100
    if (s === 0) {
        r = g = b = l
    } else {
        let q = l < 0.5 ? l * (1 + s) : l + s - l * s
        let p = 2 * l - q
        r = hue(p, q, h + n4)
        g = hue(p, q, h)
        b = hue(p, q, h - n4)
    }
    return { r: round(r * 255), g: round(g * 255), b: round(b * 255), a }
}