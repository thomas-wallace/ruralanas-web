import { Stars } from '@/components/ui/stars'
import { formatMonthYear } from '@/lib/format'
import type { Locale } from '@/lib/i18n/config'
import type { Dictionary } from '@/lib/i18n'
import type { ReviewsPage } from '@/lib/reviews/types'

/** Reseñas de una pieza. Sin ninguna, la sección no existe. */
export function ProductReviews({ page, locale, dict }: { page: ReviewsPage; locale: Locale; dict: Dictionary }) {
  if (page.reviews.length === 0) return null

  return (
    <section className="border-t border-earth/10 px-[var(--spacing-gutter)] py-[clamp(60px,8vh,110px)] lg:px-8">
      <div className="mx-auto max-w-[1000px]">
        <h2 className="m-0 font-display text-3xl font-medium">{dict.product.reviewsTitle}</h2>
        <ul className="mt-6 grid list-none gap-x-12 gap-y-9 p-0 md:grid-cols-2">
          {page.reviews.map((review) => (
            <li key={review.id}>
              <Stars rating={review.rating} />
              <p className="mt-3 mb-0 whitespace-pre-line text-[15px] leading-relaxed text-slate">{review.text}</p>
              <p className="mt-3 mb-0 font-sans text-[12px] text-earth">
                {review.author}
                <span className="text-slate"> · {formatMonthYear(review.publishedAt, locale)}</span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
