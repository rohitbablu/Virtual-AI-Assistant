function Card({ image, label, selected, onClick }) {
    
  return (
    <button
      type="button"
      aria-label={`Select ${label}`}
      aria-pressed={selected}
      className={`h-[220px] w-full max-w-[170px] overflow-hidden rounded-2xl border-2 transition sm:h-[250px] ${
        selected ? 'border-cyan-300 shadow-lg shadow-blue-950' : 'border-[#0000ff38] hover:border-white'
      }`}
      onClick={onClick}
    >
      <img src={image} alt={label} className="h-full w-full object-cover" />
    </button>
  )
}

export default Card