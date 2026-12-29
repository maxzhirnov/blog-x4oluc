if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio < 0.95) continue
      observer.unobserve(entry.target)
      entry.target.classList.add('is-typing')
    }
  }, { threshold: 0.95 })
  document.querySelectorAll('.chat-typing').forEach(line => observer.observe(line))
}
