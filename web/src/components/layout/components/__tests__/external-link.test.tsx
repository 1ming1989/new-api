import * as assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterContextProvider,
} from '@tanstack/react-router'
import { renderToStaticMarkup } from 'react-dom/server'

import { SidebarNavLink } from '../nav-group'

describe('sidebar external links', () => {
  test('preserves visible content while opening external destinations safely', () => {
    const html = renderToStaticMarkup(
      <SidebarNavLink
        item={{
          title: 'Infinite Canvas',
          url: 'https://canvas.claudegpt.cc/',
          external: true,
        }}
      >
        <svg aria-label='Canvas icon' />
        <span>Infinite Canvas</span>
        <span>New</span>
      </SidebarNavLink>
    )

    assert.match(html, /href="https:\/\/canvas\.claudegpt\.cc\/"/)
    assert.match(html, /target="_blank"/)
    assert.match(html, /rel="noopener noreferrer"/)
    assert.match(html, /aria-label="Canvas icon"/)
    assert.match(html, />Infinite Canvas</)
    assert.match(html, />New</)
  })

  test('preserves visible content for internal destinations', () => {
    const router = createRouter({
      history: createMemoryHistory({ initialEntries: ['/'] }),
      routeTree: createRootRoute(),
    })
    const html = renderToStaticMarkup(
      <RouterContextProvider router={router}>
        <SidebarNavLink item={{ title: 'Playground', url: '/playground' }}>
          <svg aria-label='Playground icon' />
          <span>Playground</span>
          <span>Beta</span>
        </SidebarNavLink>
      </RouterContextProvider>
    )

    assert.match(html, /href="\/playground"/)
    assert.match(html, /aria-label="Playground icon"/)
    assert.match(html, />Playground</)
    assert.match(html, />Beta</)
  })
})
