import { lazy, type ComponentType, type LazyExoticComponent } from "react"

type Prefetchable<T extends ComponentType<unknown>> = LazyExoticComponent<T> & {
  /** Resolves once the chunk is ready, or failed. Never rejects. */
  prefetch: () => Promise<void>
}

/**
 * React.lazy whose chunk can be warmed ahead of render (nav hover/focus/touch,
 * idle time). The factory result is memoized so prefetch and render share one
 * request; a failed prefetch clears the cache so the real render retries
 * instead of rejecting forever on a transient network error.
 */
export function lazyWithPrefetch<T extends ComponentType<unknown>>(
  factory: () => Promise<{ default: T }>,
): Prefetchable<T> {
  let promise: Promise<{ default: T }> | undefined
  let loaded: { default: T } | undefined
  const load = () => {
    promise ??= factory().then(
      (module) => (loaded = module),
      (err: unknown) => {
        promise = undefined
        throw err
      },
    )
    return promise
  }
  // A chunk that is already here must not suspend. A native promise always calls
  // back a tick late, which is enough for React to commit the Suspense fallback
  // and then hold it for 300 ms. A thenable that calls back immediately avoids that.
  const component = lazy(() => {
    const module = loaded
    if (!module) return load()
    return { then: (resolve: (m: { default: T }) => void) => resolve(module) } as unknown as Promise<{ default: T }>
  }) as Prefetchable<T>
  component.prefetch = () =>
    load().then(
      () => {},
      () => {
        // Swallow: prefetch is best-effort; the render path retries via load().
      },
    )
  return component
}
