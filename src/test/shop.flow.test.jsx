import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { currentLocation, goBack, inMain, renderApp } from './renderApp'

/** The product names in the grid, in the order they are shown, once loading has finished. */
async function shownProducts() {
  const results = await screen.findByRole('region', { name: 'Products' })
  await waitFor(() => expect(results.querySelector('[aria-busy="true"]')).toBeNull())
  const headings = within(results).queryAllByRole('heading', { level: 3 })
  return headings.map((heading) => heading.textContent)
}

function filters() {
  return within(screen.getByRole('complementary', { name: 'Filters' }))
}

describe('filters in the address', () => {
  it('shows the first twelve products, newest first, without any filter', async () => {
    renderApp('/shop')

    const names = await shownProducts()
    expect(names).toHaveLength(12)
    expect(names.slice(0, 3)).toEqual([
      'Oak Planter Stand',
      'Monstera Deliciosa',
      'Weekly Planner Pad',
    ])
    expect(inMain().getByText('Showing 1 to 12 of 24 products')).toBeInTheDocument()
    expect(filters().getByRole('radio', { name: 'All products' })).toBeChecked()
  })

  it('applies category, stock and sort order read from a link', async () => {
    renderApp('/shop?category=plants&inStock=true&sort=price-asc')

    expect(await shownProducts()).toEqual([
      'Desert Cactus',
      'Jade Succulent Bowl',
      'Trailing Money Plant',
      'Snake Plant',
      'Monstera Deliciosa',
    ])
    expect(screen.getByRole('heading', { level: 1, name: 'Plants' })).toBeInTheDocument()
    expect(filters().getByRole('radio', { name: 'Plants' })).toBeChecked()
    expect(filters().getByRole('checkbox', { name: 'In stock only' })).toBeChecked()
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('price-asc')
  })

  it('applies a search term and a price range read from a link', async () => {
    renderApp('/shop?search=pot&minPrice=300&maxPrice=600&sort=price-desc')

    expect(await shownProducts()).toEqual([
      'Mini Pot Set of 3',
      'Trailing Money Plant',
      'Glazed Ceramic Pot',
      'Macrame Hanging Planter',
    ])
    expect(screen.getByRole('searchbox', { name: 'Search products' })).toHaveValue('pot')
    expect(filters().getByLabelText('Minimum')).toHaveValue('300')
    expect(filters().getByLabelText('Maximum')).toHaveValue('600')
  })

  it('ignores values in the link that make no sense', async () => {
    renderApp('/shop?sort=cheapest&page=-2&minPrice=free')

    expect(await shownProducts()).toHaveLength(12)
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('newest')
    expect(filters().getByLabelText('Minimum')).toHaveValue('')
  })

  it('shows every product for a category the shop does not have', async () => {
    renderApp('/shop?category=umbrellas')

    expect(await shownProducts()).toHaveLength(12)
    expect(screen.getByRole('heading', { level: 1, name: 'Shop all' })).toBeInTheDocument()
    expect(filters().getByRole('radio', { name: 'All products' })).toBeChecked()
    expect(screen.queryByRole('list', { name: 'Active filters' })).not.toBeInTheDocument()
  })
})

describe('changing filters', () => {
  it('writes each change into the address and updates the list', async () => {
    const { user } = renderApp('/shop')
    await shownProducts()

    await user.click(filters().getByRole('radio', { name: 'Mugs & Bottles' }))
    expect(currentLocation()).toBe('/shop?category=mugs-bottles')
    expect(await shownProducts()).toEqual(['Speckled Mug', 'Steel Water Bottle', 'Stoneware Mug'])

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Sort by' }),
      'Price: high to low',
    )
    expect(currentLocation()).toBe('/shop?category=mugs-bottles&sort=price-desc')
    expect(await shownProducts()).toEqual(['Steel Water Bottle', 'Speckled Mug', 'Stoneware Mug'])

    await user.type(filters().getByLabelText('Maximum'), '500')
    await user.click(filters().getByRole('button', { name: 'Apply price range' }))
    expect(currentLocation()).toBe('/shop?category=mugs-bottles&maxPrice=500&sort=price-desc')
    expect(await shownProducts()).toEqual(['Speckled Mug', 'Stoneware Mug'])
  })

  it('hides products without stock when "In stock only" is ticked', async () => {
    const { user } = renderApp('/shop?category=plants')
    expect(await shownProducts()).toContain('Peace Lily')

    await user.click(filters().getByRole('checkbox', { name: 'In stock only' }))

    expect(currentLocation()).toBe('/shop?category=plants&inStock=true')
    expect(await shownProducts()).not.toContain('Peace Lily')
    expect(inMain().getByText('Showing 1 to 5 of 5 products')).toBeInTheDocument()
  })

  it('refuses a price range that is upside down or not a number', async () => {
    const { user } = renderApp('/shop')
    await shownProducts()

    await user.type(filters().getByLabelText('Minimum'), '900')
    await user.type(filters().getByLabelText('Maximum'), '300')
    await user.click(filters().getByRole('button', { name: 'Apply price range' }))
    expect(filters().getByRole('alert')).toHaveTextContent('The minimum is above the maximum.')

    await user.clear(filters().getByLabelText('Minimum'))
    await user.type(filters().getByLabelText('Minimum'), 'cheap')
    await user.click(filters().getByRole('button', { name: 'Apply price range' }))
    expect(filters().getByRole('alert')).toHaveTextContent('Use whole rupees, like 500.')
    expect(currentLocation()).toBe('/shop')
  })

  it('removes one filter with its chip and all of them with "Clear all"', async () => {
    const { user } = renderApp('/shop?search=desk&category=desk&inStock=true&sort=rating')
    await shownProducts()
    const chips = within(screen.getByRole('list', { name: 'Active filters' }))

    await user.click(chips.getByRole('button', { name: 'Remove filter: Search: desk' }))
    expect(currentLocation()).toBe('/shop?category=desk&inStock=true&sort=rating')
    expect(screen.getByRole('searchbox', { name: 'Search products' })).toHaveValue('')

    await user.click(chips.getByRole('button', { name: 'Clear all' }))
    expect(currentLocation()).toBe('/shop?sort=rating')
    expect(await shownProducts()).toHaveLength(12)
    expect(screen.queryByRole('list', { name: 'Active filters' })).not.toBeInTheDocument()
  })

  it('steps back through earlier filter states with the back button', async () => {
    const { user } = renderApp('/shop')
    await shownProducts()

    await user.click(filters().getByRole('radio', { name: 'Desk' }))
    await user.click(filters().getByRole('checkbox', { name: 'In stock only' }))
    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'mat')
    await waitFor(() =>
      expect(currentLocation()).toBe('/shop?search=mat&category=desk&inStock=true'),
    )
    expect(await shownProducts()).toEqual(['Cork Desk Mat', 'Felt Desk Mat'])

    // The search replaced its history entry instead of adding one per keystroke.
    await goBack()
    expect(currentLocation()).toBe('/shop?category=desk')
    expect(await shownProducts()).toHaveLength(6)
    expect(filters().getByRole('checkbox', { name: 'In stock only' })).not.toBeChecked()
    expect(screen.getByRole('searchbox', { name: 'Search products' })).toHaveValue('')

    await goBack()
    expect(currentLocation()).toBe('/shop')
    expect(await shownProducts()).toHaveLength(12)
    expect(filters().getByRole('radio', { name: 'All products' })).toBeChecked()
  })

  it('returns to page 1 when a filter changes', async () => {
    const { user } = renderApp('/shop?page=2')
    expect(inMain().getByText('Loading products…')).toBeInTheDocument()
    expect(await shownProducts()).toHaveLength(12)
    expect(inMain().getByText('Showing 13 to 24 of 24 products')).toBeInTheDocument()

    await user.click(filters().getByRole('radio', { name: 'Desk' }))

    expect(currentLocation()).toBe('/shop?category=desk')
    expect(await shownProducts()).toHaveLength(6)
  })
})

describe('searching', () => {
  it('waits for a pause in typing before it searches, then searches once', async () => {
    const { user, api } = renderApp('/shop')
    await shownProducts()
    const listProducts = vi.spyOn(api, 'listProducts')

    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'lamp')

    expect(currentLocation()).toBe('/shop')
    expect(listProducts).not.toHaveBeenCalled()

    await waitFor(() => expect(currentLocation()).toBe('/shop?search=lamp'))
    expect(await shownProducts()).toEqual(['Task Lamp Terracotta', 'Arc Desk Lamp'])
    expect(
      screen.getByRole('heading', { level: 1, name: 'Results for “lamp”' }),
    ).toBeInTheDocument()

    const searchedTerms = listProducts.mock.calls.map(([query]) => query.search)
    expect(searchedTerms).toEqual(['lamp'])
  })

  it('drops a search still waiting to be written when the visitor opens another page', async () => {
    const { user } = renderApp('/shop')
    await shownProducts()

    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'lamp')
    await user.click(inMain().getByRole('link', { name: 'Oak Planter Stand' }))
    await screen.findByRole('heading', { level: 1, name: 'Oak Planter Stand' })
    // Longer than the search delay, so a pending write would have fired by now.
    await new Promise((resolve) => setTimeout(resolve, 500))

    expect(currentLocation()).toBe('/product/oak-planter-stand')
    expect(screen.getByRole('searchbox', { name: 'Search products' })).toHaveValue('')
  })

  it('opens the shop with the term when the search form is submitted on another page', async () => {
    const { user } = renderApp('/cart')

    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'notebook{Enter}')

    expect(currentLocation()).toBe('/shop?search=notebook')
    expect(await shownProducts()).toEqual(['Dot Grid Notebook'])
  })

  it('keeps the other filters and returns to page 1 when the term changes', async () => {
    const { user } = renderApp('/shop?category=desk&sort=price-asc')
    await shownProducts()

    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'mat{Enter}')

    expect(currentLocation()).toBe('/shop?search=mat&category=desk&sort=price-asc')
    expect(await shownProducts()).toEqual(['Cork Desk Mat', 'Felt Desk Mat'])
  })

  it('offers a way out when nothing matches', async () => {
    const { user } = renderApp('/shop?search=umbrella&category=desk')

    expect(await screen.findByText('No products match')).toBeInTheDocument()
    expect(inMain().getByText('No products')).toBeInTheDocument()

    await user.click(inMain().getByRole('button', { name: 'Clear all filters' }))

    expect(currentLocation()).toBe('/shop')
    expect(await shownProducts()).toHaveLength(12)
  })
})

describe('pages of results', () => {
  it('moves to the next page through a link and marks the current page', async () => {
    const { user } = renderApp('/shop?sort=price-asc')
    const firstPage = await shownProducts()
    const pagination = within(screen.getByRole('navigation', { name: 'Pagination' }))
    expect(pagination.getByRole('link', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page')
    expect(pagination.getByRole('link', { name: 'Page 2' })).toHaveAttribute(
      'href',
      '/shop?sort=price-asc&page=2',
    )

    await user.click(pagination.getByRole('link', { name: 'Next' }))

    expect(currentLocation()).toBe('/shop?sort=price-asc&page=2')
    await waitFor(() =>
      expect(inMain().getByText('Showing 13 to 24 of 24 products')).toBeInTheDocument(),
    )
    const secondPage = await shownProducts()
    expect(secondPage).toHaveLength(12)
    expect(firstPage.filter((name) => secondPage.includes(name))).toEqual([])
    expect(pagination.getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
    expect(pagination.queryByRole('link', { name: 'Next' })).not.toBeInTheDocument()
  })

  it('says so when the page number is past the end', async () => {
    renderApp('/shop?page=7')

    expect(await screen.findByText('This page is empty')).toBeInTheDocument()
    expect(inMain().getByRole('link', { name: 'Go to the first page' })).toHaveAttribute(
      'href',
      '/shop',
    )
  })
})

describe('the filter panel for phones', () => {
  it('opens as a panel with the same controls and a count of the results', async () => {
    const { user } = renderApp('/shop?category=desk')
    await shownProducts()

    await user.click(inMain().getByRole('button', { name: 'Filters (1)' }))

    const panel = within(screen.getByRole('dialog', { name: 'Filters' }))
    expect(panel.getByRole('radio', { name: 'Desk' })).toBeChecked()

    await user.click(panel.getByRole('checkbox', { name: 'In stock only' }))
    expect(currentLocation()).toBe('/shop?category=desk&inStock=true')

    await user.click(await panel.findByRole('button', { name: 'Show 6 products' }))
    expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument()
  })
})
