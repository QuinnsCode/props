import { z } from "zod"
import { type Distance, distance } from "lib/common/distance"
import { url } from "lib/common/url"
import { expectTypesMatch } from "lib/typecheck"

/**
 * Props for embedding an image or raw SVG graphic in a schematic sheet.
 * At least one source is required; both sources may be provided.
 * When both are provided, imageUrl is the canonical asset source and
 * svgContent is optional materialized fallback content.
 */
export interface SchematicGraphicProps {
  /** URL or static-file import for the canonical source SVG asset. */
  imageUrl?: string
  /**
   * Complete SVG markup, including its dimensions or viewBox. Used as the
   * source when imageUrl is omitted, or as fallback content when both exist.
   */
  svgContent?: string
  /** Optional rendered width of the graphic. */
  width?: Distance
  /** Optional rendered height of the graphic. */
  height?: Distance
}

const nonemptyUrl = url.refine((value) => value.trim().length > 0, {
  message: "imageUrl cannot be empty",
})

// Zod 4's z.number() rejects Infinity itself ("Invalid input"), so check for a
// finite number first to keep this field's own message.
const positiveDistance = (fieldName: "width" | "height") => {
  const message = `${fieldName} must be a positive finite distance`
  return z
    .custom<string | number>(
      (value) => typeof value !== "number" || Number.isFinite(value),
      { message },
    )
    .pipe(distance.refine((value) => value > 0, { message }))
}

export const schematicGraphicProps = z
  .object({
    imageUrl: nonemptyUrl.optional(),
    svgContent: z
      .string()
      .refine((value) => value.trim().length > 0, {
        message: "svgContent cannot be empty",
      })
      .optional(),
    width: positiveDistance("width").optional(),
    height: positiveDistance("height").optional(),
  })
  .superRefine(({ imageUrl, svgContent }, ctx) => {
    if (imageUrl === undefined && svgContent === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one of imageUrl or svgContent is required",
      })
    }
  })

export type InferredSchematicGraphicProps = z.input<
  typeof schematicGraphicProps
>

expectTypesMatch<SchematicGraphicProps, z.input<typeof schematicGraphicProps>>(
  true,
)
