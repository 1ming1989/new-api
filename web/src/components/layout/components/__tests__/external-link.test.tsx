import * as assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { renderToStaticMarkup } from 'react-dom/server'

import { SidebarNavLink } from '../nav-group'

describe('sidebar external links', () => {
  test('opens external destinations in a separate tab without opener access', () => {
    const html = renderToStaticMarkup(
      <SidebarNavLink
        item={{
          title: 'Infinite Canvas',
          url: 'https://canvas.claudegpt.cc/',
          external: true,
        }}
      />
    )

    assert.match(html, /href="https:\/\/canvas\.claudegpt\.cc\/"/)
    assert.match(html, /target="_blank"/)
    assert.match(html, /rel="noopener noreferrer"/)
  })
})