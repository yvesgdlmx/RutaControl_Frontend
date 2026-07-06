import Card from './Card'

function StatCard({ icon: Icon, label, value, detail }) {
  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#496486]">{label}</p>
          <strong className="mt-4 block text-[30px] font-bold leading-none text-[#26384f]">{value}</strong>
        </div>
        <span className="rounded-xl bg-[#f0f8ff] p-2.5 text-[#0076bd]">
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-4 text-xs font-medium text-[#3e5b84]">{detail}</p>
    </Card>
  )
}

export default StatCard
