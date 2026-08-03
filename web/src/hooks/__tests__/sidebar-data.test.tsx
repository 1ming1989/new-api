import * as assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { INFINITE_CANVAS_SIDEBAR_LINK } from '../use-sidebar-data'

describe('authenticated sidebar data', () => {
  test('defines Infinite Canvas as a safe external destination', () => {
    assert.deepEqual(INFINITE_CANVAS_SIDEBAR_LINK, {
      titleKey: 'Infinite Canvas',
      url: 'https://canvas.claudegpt.cc/',
      external: true,
    })
  })
})