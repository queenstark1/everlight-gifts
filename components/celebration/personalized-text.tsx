import { Fragment } from 'react'

import { personalize, type TemplateVars } from '@/lib/content'

export function PersonalizedText({
  template,
  vars,
  nameClassName = 'gold-text italic',
}: {
  template: string
  vars: TemplateVars
  nameClassName?: string
}) {
  const tokens = template.split(/(\{name\})/gi)
  return (
    <>
      {tokens.map((token, index) => {
        if (/^\{name\}$/i.test(token)) {
          return (
            <span key={index} className={nameClassName}>
              {vars.name?.trim() || 'friend'}
            </span>
          )
        }
        return <Fragment key={index}>{personalize(token, vars)}</Fragment>
      })}
    </>
  )
}
