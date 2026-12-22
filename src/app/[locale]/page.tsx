import { Advantages } from "@/components/sections/Advantages"
import { BeforeAfter } from "@/components/sections/BeforeAfter"
import { BookingSection } from "@/components/sections/BookingSection"
import { Contacts } from "@/components/sections/Contacts"
import { Doctors } from "@/components/sections/Doctors"
import { Faq } from "@/components/sections/Faq"
import { Hero } from "@/components/sections/Hero"
import { Reviews } from "@/components/sections/Reviews"
import { Services } from "@/components/sections/Services"

export default function HomePage() {
  return (
    <>
      <Hero />
      <Services />
      <Advantages />
      <Doctors />
      <BeforeAfter />
      <Reviews />
      <Faq />
      <BookingSection />
      <Contacts />
    </>
  )
}
