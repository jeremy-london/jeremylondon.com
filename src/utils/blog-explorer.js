const explorer = document.querySelector('[data-blog-explorer]')

if (explorer) {
  const search = explorer.querySelector('[data-blog-search]')
  const category = explorer.querySelector('[data-blog-category]')
  const year = explorer.querySelector('[data-blog-year]')
  const tag = explorer.querySelector('[data-blog-tag]')
  const sort = explorer.querySelector('[data-blog-sort]')
  const reset = explorer.querySelector('[data-blog-reset]')
  const results = explorer.querySelector('[data-blog-results]')
  const status = explorer.querySelector('[data-blog-status]')
  const empty = explorer.querySelector('[data-blog-empty]')
  const activeFilters = explorer.querySelector('[data-blog-active-filters]')
  const cards = [...explorer.querySelectorAll('[data-blog-card]')]
  const cardModels = cards.map((card) => {
    const tags = (card.dataset.tags || '').split(' ').filter(Boolean)

    return {
      card,
      search: [
        card.querySelector('h2 a')?.textContent,
        card.querySelector('.notebook-entry__copy > p')?.textContent,
        card.dataset.search,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
      category: card.dataset.category || '',
      year: card.dataset.year || '',
      month: card.dataset.month || '',
      tags,
      tagSet: new Set(tags),
      date: Date.parse(card.dataset.date),
      minutes: Number(card.dataset.minutes),
    }
  })
  const cardsBySort = {
    newest: [...cardModels].sort((a, b) => b.date - a.date),
    oldest: [...cardModels].sort((a, b) => a.date - b.date),
    short: [...cardModels].sort((a, b) => a.minutes - b.minutes),
    long: [...cardModels].sort((a, b) => b.minutes - a.minutes),
  }
  const categoryCombo = category.closest('[data-combobox]')
  const yearCombo = year.closest('[data-combobox]')
  const tagCombo = tag.closest('[data-combobox]')
  const comboRoots = [...explorer.querySelectorAll('[data-combobox]')]
  const comboRefsByRoot = new WeakMap()
  const comboCloseTimers = new WeakMap()
  const comboRefs = comboRoots.map((combo) => {
    const input = combo.querySelector('[data-combobox-input]')
    const list = document.getElementById(input.getAttribute('aria-controls'))
    const refs = {
      root: combo,
      input,
      display: combo.querySelector('[data-combobox-value]'),
      list,
      empty: list.querySelector('[data-no-options]'),
      search: list.querySelector('[data-combobox-search]'),
      header: list.querySelector('[data-combobox-header]'),
      options: list.querySelector('[data-combobox-options]'),
      all: list.querySelector('[data-combobox-all]'),
      clear: list.querySelector('[data-combobox-clear]'),
      optionList: [...list.querySelectorAll('[data-combobox-option]')],
    }

    comboRefsByRoot.set(combo, refs)
    return refs
  })
  const openCombos = new Set()
  let viewportListenersBound = false
  let monthValue = ''

  const getComboValue = (input) => input.dataset.value || ''
  const getComboValues = (input) =>
    (input.dataset.value || '').split(',').filter(Boolean)

  const getDefaultValue = (input) => input.dataset.defaultValue || ''
  const getOptionLabel = (option) =>
    option.dataset.optionLabel || option.textContent.trim()
  const getMonthLabel = (monthValue) =>
    monthValue
      ? new Date(`${monthValue}-01T00:00:00Z`).toLocaleDateString('en-us', {
          month: 'long',
          timeZone: 'UTC',
          year: 'numeric',
        })
      : ''

  const setComboDisplay = (refs, label) => {
    if (refs.display) refs.display.textContent = label
    refs.input.value = label
  }

  const getFilterLabel = (combo) => {
    const filter = combo.dataset.filter || 'option'
    if (filter === 'category') return 'categories'
    if (filter === 'year') return 'years'
    if (filter === 'tag') return 'tags'
    return 'options'
  }

  const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

  const matchesWildcardTerm = (haystack, term) => {
    if (!term) return true
    if (!term.includes('*')) return haystack.includes(term)

    const pattern = term
      .split('*')
      .map((part) => escapeRegExp(part))
      .join('.*')

    return new RegExp(`^${pattern}$`, 'i').test(haystack)
  }

  const matchesSearch = (text, query) => {
    const haystack = text
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)

    if (terms.length === 0) return true

    return terms.every((term) => matchesWildcardTerm(haystack, term))
  }

  let applyFrame = 0
  let repositionFrame = 0
  let lastAppliedSortValue = 'newest'

  const scheduleApply = () => {
    if (applyFrame) return
    applyFrame = window.requestAnimationFrame(() => {
      applyFrame = 0
      apply()
    })
  }

  const scheduleRepositionOpenCombos = () => {
    if (openCombos.size === 0) return
    if (repositionFrame) return
    repositionFrame = window.requestAnimationFrame(() => {
      repositionFrame = 0
      repositionOpenCombos()
    })
  }

  const updateClearState = (combo) => {
    const refs = comboRefsByRoot.get(combo)
    if (!refs) return
    const { input, clear } = refs
    const hasValue = getComboValue(input) !== getDefaultValue(input)

    if (!clear) return
    clear.classList.toggle('hidden', !hasValue)
    clear.classList.toggle('inline-flex', hasValue)
  }

  const updateAllState = (combo) => {
    const refs = comboRefsByRoot.get(combo)
    if (!refs) return
    const { input, all } = refs
    const hasValue = getComboValue(input) !== getDefaultValue(input)

    if (!all) return
    all.classList.toggle('hidden', !hasValue)
    all.classList.toggle('inline-flex', hasValue)
  }

  const optionLabel = (input, value) => {
    const refs = comboRefsByRoot.get(input.closest('[data-combobox]'))
    const option = refs.optionList.find((item) => item.dataset.value === value)
    return option ? getOptionLabel(option) : value
  }

  const renderActiveFilters = (state) => {
    const chips = []

    state.categoryValues.forEach((value) => {
      chips.push({
        key: `category-${value}`,
        label: `Category: ${optionLabel(category, value)}`,
        value,
        filter: 'category',
      })
    })

    state.tagValues.forEach((value) => {
      chips.push({
        key: `tag-${value}`,
        label: `Tag: ${optionLabel(tag, value)}`,
        value,
        filter: 'tag',
      })
    })

    state.yearValues.forEach((value) => {
      chips.push({
        key: `year-${value}`,
        label: `Year: ${value}`,
        value,
        filter: 'year',
      })
    })

    if (state.monthValue) {
      chips.push({
        key: `month-${state.monthValue}`,
        label: `Month: ${getMonthLabel(state.monthValue)}`,
        value: state.monthValue,
        filter: 'month',
      })
    }

    if (state.sortValue !== 'newest') {
      chips.push({
        key: `sort-${state.sortValue}`,
        label: `Sort: ${optionLabel(sort, state.sortValue)}`,
        value: state.sortValue,
        filter: 'sort',
      })
    }

    activeFilters.replaceChildren()
    activeFilters.classList.toggle('hidden', chips.length === 0)

    if (chips.length === 0) return

    chips.forEach((chip) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.activeFilter = chip.key
      button.dataset.filter = chip.filter
      button.dataset.value = chip.value
      button.className =
        'motion-lift inline-flex min-h-9 items-center gap-2 rounded-full border border-gray-200 bg-white px-3 text-sm text-gray-700 transition hover:bg-gray-100 hover:text-gray-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300 dark:hover:bg-gray-900 dark:hover:text-white dark:focus-visible:ring-orange-500'

      const label = document.createElement('span')
      label.textContent = chip.label

      const icon = document.createElement('span')
      icon.setAttribute('aria-hidden', 'true')
      icon.textContent = '×'
      icon.className = 'ml-1 text-base leading-none text-gray-400'

      button.append(label, icon)
      activeFilters.appendChild(button)
    })
  }

  const setOptionState = (combo, selectedValues) => {
    const refs = comboRefsByRoot.get(combo)
    if (!refs) return
    const selectedSet = new Set(selectedValues)
    refs.optionList.forEach((option) => {
      const selected =
        option.dataset.value === ''
          ? selectedSet.size === 0
          : selectedSet.has(option.dataset.value)
      option.setAttribute('aria-selected', String(selected))
      option.classList.toggle('bg-blue-50', selected)
      option.classList.toggle('text-blue-700', selected)
      option.classList.toggle('dark:bg-orange-950/30', selected)
      option.classList.toggle('dark:text-orange-300', selected)
    })
  }

  const setComboValues = (input, values) => {
    const combo = input.closest('[data-combobox]')
    const refs = comboRefsByRoot.get(combo)
    if (!refs) return
    const isMulti = combo.hasAttribute('data-multi')
    const { optionList: options } = refs
    const fallback = options[0]

    if (isMulti) {
      const validValues = values.filter((value) =>
        options.some((option) => option.dataset.value === value && value),
      )
      const defaultLabel =
        input.dataset.defaultLabel || fallback.textContent.trim()

      input.dataset.value = validValues.join(',')
      if (validValues.length === 0) {
        setComboDisplay(refs, defaultLabel)
      } else if (validValues.length === 1) {
        const selectedOption = options.find(
          (option) => option.dataset.value === validValues[0],
        )
        setComboDisplay(
          refs,
          selectedOption ? getOptionLabel(selectedOption) : defaultLabel,
        )
      } else {
        setComboDisplay(
          refs,
          `${validValues.length} ${getFilterLabel(combo)} selected`,
        )
      }
      setOptionState(combo, validValues)
      updateClearState(combo)
      updateAllState(combo)
      return
    }

    const value = values[0] ?? getDefaultValue(input)
    const option =
      options.find((candidate) => candidate.dataset.value === value) || fallback
    const defaultLabel =
      input.dataset.defaultLabel || fallback.textContent.trim()

    input.dataset.value = option.dataset.value || ''
    setComboDisplay(
      refs,
      option.dataset.value ? getOptionLabel(option) : defaultLabel,
    )
    setOptionState(combo, [input.dataset.value])
    updateClearState(combo)
    updateAllState(combo)
  }

  const setComboValue = (input, value) => {
    setComboValues(input, value ? [value] : [])
  }

  const selectComboOption = (combo, value) => {
    const refs = comboRefsByRoot.get(combo)
    if (!refs) return
    const { input } = refs
    const isMulti = combo.hasAttribute('data-multi')

    if (isMulti) {
      const current = getComboValues(input)
      const next =
        value === ''
          ? []
          : current.includes(value)
            ? current.filter((item) => item !== value)
            : [...current, value]

      setComboValues(input, next)
      scheduleApply()
      // Keep keyboard focus on the selected option for multiple choices.
      if (!refs.list.contains(document.activeElement))
        (refs.search ?? input).focus()
      return
    }

    setComboValue(input, value)
    closeCombo(combo)
    scheduleApply()
    input.focus()
  }

  const closeCombo = (combo) => {
    const refs = comboRefsByRoot.get(combo)
    if (!refs) return
    const { input, list } = refs

    list.inert = true
    input.setAttribute('aria-expanded', 'false')
    list.classList.remove('opacity-100', 'translate-y-0', 'pointer-events-auto')
    list.classList.add('opacity-0', '-translate-y-2', 'pointer-events-none')
    list.dataset.open = 'false'
    if (refs.options) refs.options.style.maxHeight = ''
    openCombos.delete(combo)
    window.clearTimeout(comboCloseTimers.get(combo))
    comboCloseTimers.set(
      combo,
      window.setTimeout(() => {
        if (input.getAttribute('aria-expanded') === 'false') {
          list.classList.add('hidden')
        }
      }, 220),
    )
    if (openCombos.size === 0) {
      window.removeEventListener('resize', scheduleRepositionOpenCombos)
      window.visualViewport?.removeEventListener(
        'resize',
        scheduleRepositionOpenCombos,
      )
      window.visualViewport?.removeEventListener(
        'scroll',
        scheduleRepositionOpenCombos,
      )
      window.removeEventListener('scroll', scheduleRepositionOpenCombos, true)
      viewportListenersBound = false
    }
  }

  const positionComboList = (combo) => {
    const refs = comboRefsByRoot.get(combo)
    if (!refs) return
    const { input, list, header, options } = refs
    const rect = input.getBoundingClientRect()
    const margin = 8
    const viewportPadding = 12
    const width = Math.min(rect.width, window.innerWidth - viewportPadding * 2)
    const left = Math.min(
      Math.max(viewportPadding, rect.left),
      window.innerWidth - viewportPadding - width,
    )

    list.style.left = `${left}px`
    list.style.width = `${width}px`
    // A phone keyboard can shrink and shift the visible viewport.
    const viewport = window.visualViewport
    const start = (viewport?.offsetTop ?? 0) + viewportPadding
    const end =
      start + (viewport?.height ?? window.innerHeight) - 2 * viewportPadding
    const below = end - rect.bottom - margin
    const above = rect.top - start - margin
    const chromeHeight = (header?.offsetHeight ?? 0) + 18
    const naturalHeight =
      chromeHeight + (options?.scrollHeight ?? list.scrollHeight)
    const placeAbove = below < naturalHeight && above > below
    const space = placeAbove ? above : below
    const panelHeight = Math.min(
      naturalHeight,
      end - start,
      Math.max(chromeHeight + 88, space),
    )
    const anchor = placeAbove
      ? rect.top - panelHeight - margin
      : rect.bottom + margin
    const top = Math.max(start, Math.min(anchor, end - panelHeight))

    list.style.top = `${top}px`
    list.style.maxHeight = `${panelHeight}px`
    list.style.overflowY = 'auto'

    const optionsHeight = Math.max(88, panelHeight - chromeHeight)
    if (options) options.style.maxHeight = `${optionsHeight}px`
  }

  const openCombo = (combo) => {
    const refs = comboRefsByRoot.get(combo)
    if (!refs) return
    const { input, list, search } = refs

    window.clearTimeout(comboCloseTimers.get(combo))
    comboRefs.forEach(({ root: otherCombo }) => {
      if (otherCombo !== combo) closeCombo(otherCombo)
    })

    if (list.parentElement !== document.body) {
      document.body.appendChild(list)
    }

    list.inert = false
    input.setAttribute('aria-expanded', 'true')
    list.classList.remove('hidden')
    list.dataset.open = 'false'
    openCombos.add(combo)
    if (!viewportListenersBound) {
      window.addEventListener('resize', scheduleRepositionOpenCombos)
      window.visualViewport?.addEventListener(
        'resize',
        scheduleRepositionOpenCombos,
      )
      window.visualViewport?.addEventListener(
        'scroll',
        scheduleRepositionOpenCombos,
      )
      window.addEventListener('scroll', scheduleRepositionOpenCombos, true)
      viewportListenersBound = true
    }
    if (search) search.value = ''
    filterComboOptions(combo)
    updateClearState(combo)
    updateAllState(combo)
    positionComboList(combo)
    requestAnimationFrame(() => {
      if (list.inert) return
      list.dataset.open = 'true'
      list.classList.remove(
        'opacity-0',
        '-translate-y-2',
        'pointer-events-none',
      )
      list.classList.add('opacity-100', 'translate-y-0', 'pointer-events-auto')
    })
  }

  const filterComboOptions = (combo) => {
    const refs = comboRefsByRoot.get(combo)
    if (!refs) return 0
    const { search, optionList: options } = refs
    const query = search?.value.trim().toLowerCase() ?? ''
    let shown = 0

    options.forEach((option) => {
      const label = getOptionLabel(option).toLowerCase()
      const matches =
        !option.hasAttribute('data-unavailable') && label.includes(query)
      option.hidden = !matches
      option.tabIndex =
        matches &&
        (options.includes(document.activeElement)
          ? option === document.activeElement
          : shown === 0)
          ? 0
          : -1
      if (matches) shown += 1
    })

    if (refs.empty) refs.empty.hidden = shown > 0
    return shown
  }

  const resetComboSearch = (combo) => {
    const refs = comboRefsByRoot.get(combo)
    if (refs?.search) {
      refs.search.value = ''
    }
    filterComboOptions(combo)
    if (
      comboRefsByRoot.get(combo)?.input.getAttribute('aria-expanded') === 'true'
    ) {
      scheduleRepositionOpenCombos()
    }
  }

  const readState = () => ({
    query: search.value.trim(),
    categoryValues: getComboValues(category),
    yearValues: getComboValues(year),
    tagValues: getComboValues(tag),
    monthValue,
    sortValue: getComboValue(sort) || 'newest',
  })

  const matchesCard = (card, state, omitted = {}) => {
    if (!matchesSearch(card.search, state.query)) {
      return false
    }

    if (!omitted.category) {
      const categoryMatch =
        state.categoryValues.length === 0 ||
        state.categoryValues.includes(card.category)
      if (!categoryMatch) return false
    }

    if (!omitted.year) {
      const yearMatch =
        state.yearValues.length === 0 || state.yearValues.includes(card.year)
      if (!yearMatch) return false
    }

    if (!omitted.month && state.monthValue) {
      if (card.month !== state.monthValue) return false
    }

    if (!omitted.tag) {
      const tagMatch =
        state.tagValues.length === 0 ||
        state.tagValues.some((tagValue) => card.tagSet.has(tagValue))
      if (!tagMatch) return false
    }

    return true
  }

  const updateOptionVisibility = (combo, counts, selectedValues) => {
    const refs = comboRefsByRoot.get(combo)
    if (!refs) return
    const selectedSet = new Set(selectedValues)
    refs.optionList.forEach((option) => {
      const value = option.dataset.value || ''
      const count = counts.get(value) ?? 0
      const selected = selectedSet.has(value)
      const countNode = option.querySelector('[data-option-count]')

      if (countNode) {
        countNode.textContent = `(${count})`
      }

      option.toggleAttribute(
        'data-unavailable',
        value !== '' && count === 0 && !selected,
      )
    })
    filterComboOptions(combo)
  }

  const refreshFilterOptions = (state) => {
    const categoryCounts = new Map()
    const tagCounts = new Map()
    const yearCounts = new Map()

    cardModels.forEach((card) => {
      if (matchesCard(card, state, { category: true })) {
        categoryCounts.set(
          card.category,
          (categoryCounts.get(card.category) ?? 0) + 1,
        )
      }

      if (matchesCard(card, state, { tag: true })) {
        card.tags.forEach((value) => {
          tagCounts.set(value, (tagCounts.get(value) ?? 0) + 1)
        })
      }

      if (matchesCard(card, state, { year: true })) {
        yearCounts.set(card.year, (yearCounts.get(card.year) ?? 0) + 1)
      }
    })

    updateOptionVisibility(categoryCombo, categoryCounts, state.categoryValues)
    updateOptionVisibility(tagCombo, tagCounts, state.tagValues)
    updateOptionVisibility(yearCombo, yearCounts, state.yearValues)
  }

  comboRefs.forEach((refs) => {
    const { root: combo, input, all, clear, optionList: options } = refs

    input.addEventListener('click', () => {
      const expanded = input.getAttribute('aria-expanded') === 'true'
      expanded ? closeCombo(combo) : openCombo(combo)
      if (!expanded) {
        ;(refs.search ?? refs.optionList[0])?.focus()
      }
    })

    const visibleOptions = () =>
      options.filter((option) => !option.hidden && !option.disabled)
    combo.addEventListener('keydown', (event) => {
      if (event.altKey || event.metaKey || event.ctrlKey) return
      if (event.key === 'Escape') {
        closeCombo(combo)
        input.focus()
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        openCombo(combo)
        const visible = visibleOptions()
        ;(event.key === 'ArrowUp'
          ? visible.at(-1)
          : (refs.search ?? visible[0])
        )?.focus()
      }
    })
    refs.list.addEventListener('focusin', (event) => {
      if (options.includes(event.target)) {
        options.forEach((option) => {
          option.tabIndex = option === event.target ? 0 : -1
        })
      }
    })
    refs.list.addEventListener('keydown', (event) => {
      if (event.altKey || event.metaKey || event.ctrlKey) return
      if (event.key === 'Escape') {
        event.preventDefault()
        closeCombo(combo)
        input.focus()
        return
      }
      if (event.key === 'Tab') {
        const targets = [...refs.list.querySelectorAll('input, button')].filter(
          (node) =>
            node.getClientRects().length &&
            !node.disabled &&
            (node.tabIndex >= 0 || event.target === node),
        )
        if (event.target === (event.shiftKey ? targets[0] : targets.at(-1))) {
          closeCombo(combo)
          input.focus()
          if (event.shiftKey) event.preventDefault()
        }
        return
      }
      const visible = visibleOptions()
      if (!visible.length) return
      const i = visible.indexOf(event.target)
      const key = event.key
      if (
        key === 'ArrowUp' ||
        key === 'ArrowDown' ||
        (i >= 0 && ['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(key))
      ) {
        event.preventDefault()
        const back = key === 'ArrowUp' || key === 'ArrowLeft'
        const next =
          key === 'Home'
            ? 0
            : key === 'End'
              ? visible.length - 1
              : i < 0
                ? back
                  ? visible.length - 1
                  : 0
                : (i + (back ? -1 : 1) + visible.length) % visible.length
        visible[next].focus()
      }
    })
    refs.list.addEventListener('focusout', (event) => {
      if (
        event.relatedTarget &&
        !refs.list.contains(event.relatedTarget) &&
        !combo.contains(event.relatedTarget)
      )
        closeCombo(combo)
    })

    refs.search?.addEventListener('input', () => {
      filterComboOptions(combo)
      scheduleRepositionOpenCombos()
    })

    all?.addEventListener('click', () => {
      setComboValue(input, all.dataset.value || '')
      resetComboSearch(combo)
      scheduleApply()
      if (!combo.hasAttribute('data-multi')) closeCombo(combo)
      if (refs.search) {
        refs.search.focus()
      } else {
        input.focus()
      }
    })

    clear?.addEventListener('click', () => {
      setComboValue(input, getDefaultValue(input))
      resetComboSearch(combo)
      scheduleApply()
      if (refs.search) {
        refs.search.focus()
      } else {
        input.focus()
      }
    })

    options.forEach((option) => {
      option.addEventListener('click', () => {
        selectComboOption(combo, option.dataset.value || '')
      })
    })
  })

  document.addEventListener('click', (event) => {
    comboRefs.forEach(({ root: combo, list }) => {
      if (!combo.contains(event.target) && !list.contains(event.target)) {
        closeCombo(combo)
      }
    })
  })

  const repositionOpenCombos = () => {
    openCombos.forEach((combo) => {
      const refs = comboRefsByRoot.get(combo)
      if (!refs || !document.contains(combo)) {
        openCombos.delete(combo)
        return
      }
      if (refs.input.getAttribute('aria-expanded') === 'true') {
        positionComboList(combo)
      } else {
        openCombos.delete(combo)
      }
    })
  }

  const updateUrl = ({
    query,
    categoryValue,
    yearValue,
    tagValue,
    monthValue,
    sortValue,
  }) => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (categoryValue) params.set('category', categoryValue)
    if (yearValue) params.set('year', yearValue)
    if (tagValue) params.set('tag', tagValue)
    if (monthValue) params.set('month', monthValue)
    if (sortValue !== 'newest') params.set('sort', sortValue)
    const next = params.toString()
      ? `${window.location.pathname}?${params.toString()}`
      : window.location.pathname
    window.history.replaceState({}, '', next)
  }

  let lastAppliedKey = ''
  const getStateKey = (state) =>
    [
      state.query,
      state.categoryValues.join(','),
      state.yearValues.join(','),
      state.tagValues.join(','),
      state.monthValue,
      state.sortValue,
    ].join('|')

  const apply = () => {
    const state = readState()
    const stateKey = getStateKey(state)
    if (stateKey === lastAppliedKey) {
      scheduleRepositionOpenCombos()
      return
    }
    lastAppliedKey = stateKey

    const sorted = cardsBySort[state.sortValue] ?? cardsBySort.newest
    const matching = sorted.filter((card) => matchesCard(card, state))

    const matchingSet = new Set(matching.map((model) => model.card))
    const sortChanged = state.sortValue !== lastAppliedSortValue

    if (sortChanged) {
      const fragment = document.createDocumentFragment()
      sorted.forEach((model) => {
        model.card.hidden = !matchingSet.has(model.card)
        fragment.appendChild(model.card)
      })
      results.appendChild(fragment)
      lastAppliedSortValue = state.sortValue
    } else {
      cards.forEach((card) => {
        const hide = !matchingSet.has(card)
        if (card.hidden !== hide) card.hidden = hide
      })
    }

    const totalLabel = `${matching.length} ${
      matching.length === 1 ? 'post' : 'posts'
    }`
    status.textContent = totalLabel
    explorer.dispatchEvent(new Event('archive-filter'))
    empty.classList.toggle('hidden', matching.length !== 0)
    const hasActiveFilters =
      state.query ||
      state.categoryValues.length > 0 ||
      state.yearValues.length > 0 ||
      state.tagValues.length > 0 ||
      state.monthValue ||
      state.sortValue !== 'newest'
    reset.classList.toggle('hidden', !hasActiveFilters)
    reset.classList.toggle('inline-flex', Boolean(hasActiveFilters))

    refreshFilterOptions(state)
    renderActiveFilters(state)

    updateUrl({
      query: state.query,
      categoryValue: state.categoryValues.join(','),
      yearValue: state.yearValues.join(','),
      tagValue: state.tagValues.join(','),
      monthValue: state.monthValue,
      sortValue: state.sortValue,
    })

    scheduleRepositionOpenCombos()
  }

  const hydrateFromUrl = () => {
    const params = new URLSearchParams(window.location.search)
    search.value = params.get('q') ?? ''
    setComboValues(category, (params.get('category') ?? '').split(','))
    setComboValues(year, (params.get('year') ?? '').split(','))
    setComboValues(tag, (params.get('tag') ?? '').split(','))
    setComboValue(sort, params.get('sort') ?? 'newest')
    monthValue = params.get('month') ?? ''
    apply()
  }

  ;[search].forEach((control) => {
    control.addEventListener('input', scheduleApply)
    control.addEventListener('change', scheduleApply)
  })

  reset.addEventListener('click', () => {
    search.value = ''
    setComboValue(category, '')
    setComboValue(year, '')
    setComboValue(tag, '')
    setComboValue(sort, 'newest')
    monthValue = ''
    for (const { root } of comboRefs) resetComboSearch(root)
    scheduleApply()
    search.focus()
  })

  activeFilters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-active-filter]')
    if (!button) return

    const filter = button.dataset.filter
    const value = button.dataset.value

    if (filter === 'q') {
      search.value = ''
    } else if (filter === 'category') {
      setComboValues(
        category,
        getComboValues(category).filter((item) => item !== value),
      )
    } else if (filter === 'tag') {
      setComboValues(
        tag,
        getComboValues(tag).filter((item) => item !== value),
      )
    } else if (filter === 'year') {
      setComboValues(
        year,
        getComboValues(year).filter((item) => item !== value),
      )
    } else if (filter === 'month') {
      monthValue = ''
    } else if (filter === 'sort') {
      setComboValue(sort, 'newest')
    }

    scheduleApply()
    search.focus()
  })

  hydrateFromUrl()
}
