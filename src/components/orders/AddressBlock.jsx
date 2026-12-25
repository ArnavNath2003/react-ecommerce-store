/** A delivery address laid out the way it would be written on a parcel. */
export default function AddressBlock({ address }) {
  const { fullName, phone, line1, line2, city, state, pincode } = address

  return (
    <address className="text-sm leading-relaxed break-words not-italic">
      <span className="block font-bold">{fullName}</span>
      <span className="block">{line1}</span>
      {line2 && <span className="block">{line2}</span>}
      <span className="block">
        {city}, {state} {pincode}
      </span>
      <span className="block text-muted">Phone {phone}</span>
    </address>
  )
}
