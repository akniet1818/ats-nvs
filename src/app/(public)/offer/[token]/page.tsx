import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { OfferWithDetails } from '@/types/offer'
import OfferResponse from '@/components/offers/OfferResponse'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'

interface Props {
  params: Promise<{ token: string }>
}

export default async function OfferPage({ params }: Props) {
  const { token } = await params
  const supabase = getSupabaseAdmin()

  const { data } = await supabase
    .from('offers')
    .select(`
      *,
      candidate:candidates(full_name, email, telegram),
      job:jobs(title, grade, employment_type)
    `)
    .eq('token', token)
    .maybeSingle()

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] flex items-center justify-center px-6">
        <div className="text-center text-white">
          <p className="text-3xl font-bold mb-3">Ссылка недействительна</p>
          <p className="text-gray-400">Эта страница больше не доступна или срок оффера истёк.</p>
        </div>
      </div>
    )
  }

  const offer = data as OfferWithDetails

  if (offer.status === 'accepted') {
    const formattedDate = format(new Date(offer.start_date), 'd MMMM yyyy', { locale: ru })
    const firstName = offer.candidate.full_name.split(' ')[0]
    return (
      <div className="min-h-screen bg-[#0F0F0F] flex items-center justify-center px-6">
        <div className="text-center text-white max-w-md">
          <div className="text-5xl mb-4">🎉</div>
          <h1 className="text-2xl font-bold mb-2">Поздравляем, {firstName}!</h1>
          <p className="text-gray-400 mb-1">Ты уже принял оффер. Добро пожаловать в команду NVS!</p>
          <p className="text-gray-400">Дата выхода: <strong className="text-white">{formattedDate}</strong></p>
        </div>
      </div>
    )
  }

  if (offer.status === 'rejected') {
    const firstName = offer.candidate.full_name.split(' ')[0]
    return (
      <div className="min-h-screen bg-[#0F0F0F] flex items-center justify-center px-6">
        <div className="text-center text-white max-w-md">
          <div className="text-5xl mb-4">😔</div>
          <h1 className="text-2xl font-bold mb-2">Жаль, {firstName}</h1>
          <p className="text-gray-400">Ты уже отклонил этот оффер. Если передумаешь — напиши нам.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-white px-6 py-16 flex flex-col items-center">
      <div className="w-full max-w-lg">
        <div className="mb-12 text-center">
          <span className="text-xl font-bold tracking-tight">NVS</span>
          <span className="text-gray-500 text-sm ml-2">Nomad Venture Studio</span>
        </div>

        <OfferResponse offer={offer} />
      </div>
    </div>
  )
}
