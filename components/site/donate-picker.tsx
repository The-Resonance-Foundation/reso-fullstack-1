"use client"

import { useState } from "react"
import { pricing } from "@/content"
import { siteConfig } from "@/lib/config/site"

/** Shows what a gift does, then hands off to PayPal, where the donor enters the amount. */
export function DonatePicker() {
  const [amount, setAmount] = useState("50")
  const [custom, setCustom] = useState("")
  const gift = custom || amount

  return (
    <div className="rf-form">
      <fieldset className="rf-tiers">
        <legend>Pick an amount</legend>
        {pricing.donationImpact.map((tier) => {
          const value = String(tier.amount)
          return (
            <label key={value}>
              <input
                type="radio"
                name="amount"
                value={value}
                checked={!custom && amount === value}
                onChange={() => {
                  setAmount(value)
                  setCustom("")
                }}
              />
              <b>${value}</b>
              <span>{tier.description}</span>
            </label>
          )
        })}
      </fieldset>
      <label className="rf-field">
        <span>Or enter another amount (USD)</span>
        <input
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          placeholder="$"
          value={custom}
          onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))}
        />
      </label>
      <a
        className="rf-btn rf-btn-gold"
        href={siteConfig.donation.paypal}
        target="_blank"
        rel="noopener noreferrer"
      >
        Give ${gift} with PayPal
      </a>
      <p className="rf-form-note">PayPal opens in a new tab. Enter ${gift} there to finish.</p>
    </div>
  )
}
