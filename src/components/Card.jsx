function Card({ children, className = '' }) {
  return (
    <section className={`rounded-[28px] border border-[#d8e1ec] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.10)] ${className}`}>
      {children}
    </section>
  )
}

export default Card
