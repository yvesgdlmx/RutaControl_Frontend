function PageHeader({ title, description, action }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-[30px] font-bold leading-tight text-[#26384f]">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#3e5b84]">{description}</p>
      </div>
      {action}
    </div>
  )
}

export default PageHeader
