/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import type { EndpointDoc, EndpointParameter, PricingModel } from '../types'
import { buildSupportedParameters as buildLegacySupportedParameters } from './mock-stats'

type SupportedParameter = ReturnType<
  typeof buildLegacySupportedParameters
>[number]

export type ModelApiCategory =
  | 'reasoning'
  | 'embedding'
  | 'image'
  | 'video'
  | 'chat'

export type CodeSampleLanguage =
  | 'curl'
  | 'python'
  | 'typescript'
  | 'javascript'

export type CodeSampleContext = {
  baseUrl: string
  apiKeyEnv: string
  modelName: string
  endpointType: string
  endpointPath: string
  method?: string
  contentType?: string
  example?: Record<string, unknown>
}

export type ReadableConstraint = {
  label: string
  description: string
}

const VIDEO_PARAMETERS: EndpointParameter[] = [
  {
    name: 'model',
    type: 'string',
    description: 'Model name',
    required: true,
  },
  {
    name: 'prompt',
    type: 'string',
    description: 'Text description of the desired video',
    required: true,
  },
  {
    name: 'duration',
    type: 'integer',
    description: 'Video length in seconds',
  },
  {
    name: 'aspect_ratio',
    type: 'string',
    description: 'Output aspect ratio',
  },
  {
    name: 'images',
    type: 'array',
    description: 'Reference image URLs',
  },
  {
    name: 'videos',
    type: 'array',
    description: 'Reference video URLs',
  },
  {
    name: 'audios',
    type: 'array',
    description: 'Reference audio URLs',
  },
]

function rangeOf(parameter: EndpointParameter): string | undefined {
  const hasMinimum = parameter.minimum !== undefined
  const hasMaximum = parameter.maximum !== undefined
  if (hasMinimum && hasMaximum) {
    return `${parameter.minimum} ~ ${parameter.maximum}`
  }
  if (hasMinimum) return `>= ${parameter.minimum}`
  if (hasMaximum) return `<= ${parameter.maximum}`
  return undefined
}

function supportedParameterOf(
  parameter: EndpointParameter
): SupportedParameter {
  return {
    name: parameter.name,
    type: parameter.enum?.length ? 'enum' : (parameter.type ?? 'string'),
    defaultValue:
      typeof parameter.default === 'string' ||
      typeof parameter.default === 'number' ||
      typeof parameter.default === 'boolean'
        ? parameter.default
        : undefined,
    range: rangeOf(parameter),
    enumValues: parameter.enum,
    descriptionKey: parameter.description ?? '',
    required: parameter.required,
  }
}

export function getModelApiCategory(model: PricingModel): ModelApiCategory {
  const endpointTypes = model.supported_endpoint_types ?? []
  if (endpointTypes.includes('openai-video')) return 'video'
  if (endpointTypes.includes('image-generation')) return 'image'
  if (
    endpointTypes.includes('embeddings') ||
    endpointTypes.includes('jina-rerank')
  ) {
    return 'embedding'
  }
  if (/^o[1-4]|reasoning|thinking|deepseek-r/i.test(model.model_name)) {
    return 'reasoning'
  }
  if (/embed|embedding|rerank/i.test(model.model_name)) return 'embedding'
  if (/dall-e|gpt-image|imagen|flux|stable.?diffusion/i.test(model.model_name)) {
    return 'image'
  }
  if (/sora|veo|kling|pika|video|wan-|hunyuanvideo/i.test(model.model_name)) {
    return 'video'
  }
  return 'chat'
}

export function getPreferredEndpointType(model: PricingModel): string {
  const endpointTypes = model.supported_endpoint_types ?? []
  if (endpointTypes.includes('openai-video')) return 'openai-video'
  return endpointTypes[0] ?? Object.keys(model.endpoint_docs ?? {})[0] ?? ''
}

export function getModelEndpointDoc(
  model: PricingModel,
  endpointType = getPreferredEndpointType(model)
): EndpointDoc | undefined {
  return model.endpoint_docs?.[endpointType]
}

export function buildSupportedParameters(
  model: PricingModel,
  endpointType = getPreferredEndpointType(model)
): SupportedParameter[] {
  const configured = getModelEndpointDoc(model, endpointType)?.parameters
  if (configured?.length) return configured.map(supportedParameterOf)
  if (endpointType === 'openai-video' || getModelApiCategory(model) === 'video') {
    return VIDEO_PARAMETERS.map(supportedParameterOf)
  }
  return buildLegacySupportedParameters(model)
}

export function getReadableConstraints(
  model: PricingModel,
  endpointType = getPreferredEndpointType(model)
): ReadableConstraint[] {
  return (getModelEndpointDoc(model, endpointType)?.constraints ?? []).map(
    (constraint) => ({
      label: constraint.parameter || 'Request',
      description: constraint.description,
    })
  )
}

function defaultExample(context: CodeSampleContext): Record<string, unknown> {
  if (context.endpointType === 'openai-video') {
    return {
      model: context.modelName,
      prompt: 'A paper boat sailing across a moonlit lake',
      duration: 5,
      aspect_ratio: '16:9',
    }
  }
  if (context.endpointType === 'image-generation') {
    return {
      model: context.modelName,
      prompt: 'A serene koi pond at sunset, ukiyo-e style.',
      size: '1024x1024',
      n: 1,
    }
  }
  if (
    context.endpointType === 'embeddings' ||
    context.endpointType === 'jina-rerank'
  ) {
    return {
      model: context.modelName,
      input: 'The food was delicious and the waiter was friendly.',
    }
  }
  if (context.endpointType === 'gemini') {
    return {
      contents: [
        {
          parts: [
            { text: 'Explain quantum entanglement in one paragraph.' },
          ],
        },
      ],
    }
  }
  if (context.endpointType === 'anthropic') {
    return {
      model: context.modelName,
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: 'Explain quantum entanglement in one paragraph.',
        },
      ],
    }
  }
  if (context.endpointType === 'openai-response') {
    return {
      model: context.modelName,
      input: 'Explain quantum entanglement in one paragraph.',
    }
  }
  return {
    model: context.modelName,
    messages: [
      {
        role: 'user',
        content: 'Explain quantum entanglement in one paragraph.',
      },
    ],
  }
}

function bodyOf(context: CodeSampleContext): Record<string, unknown> {
  const example = context.example ?? defaultExample(context)
  if ('model' in example) return example
  if (context.endpointType === 'gemini') return example
  return { model: context.modelName, ...example }
}

function pythonLiteral(value: unknown, indent = 0): string {
  if (value === null) return 'None'
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'number') return String(value)
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const padding = ' '.repeat(indent + 4)
    const closingPadding = ' '.repeat(indent)
    const items = value
      .map((item) => pythonLiteral(item, indent + 4))
      .join(`,\n${padding}`)
    return `[\n${padding}${items}\n${closingPadding}]`
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
    if (entries.length === 0) return '{}'
    const padding = ' '.repeat(indent + 4)
    const closingPadding = ' '.repeat(indent)
    const items = entries
      .map(
        ([key, item]) =>
          `${JSON.stringify(key)}: ${pythonLiteral(item, indent + 4)}`
      )
      .join(`,\n${padding}`)
    return `{\n${padding}${items}\n${closingPadding}}`
  }
  return 'None'
}

function authorizationHeaders(context: CodeSampleContext): string[] {
  if (context.endpointType === 'anthropic') {
    return [
      `'x-api-key': process.env.${context.apiKeyEnv} ?? ''`,
      `'anthropic-version': '2023-06-01'`,
    ]
  }
  return [
    `Authorization: \`Bearer \${process.env.${context.apiKeyEnv}}\``,
  ]
}

export function buildModelCodeSample(
  language: CodeSampleLanguage,
  context: CodeSampleContext
): string {
  const url = `${context.baseUrl.replace(/\/$/, '')}${context.endpointPath}`
  const method = (context.method ?? 'POST').toUpperCase()
  const contentType = context.contentType ?? 'application/json'
  const body = bodyOf(context)
  const bodyJson = JSON.stringify(body, null, 2)

  if (language === 'curl') {
    const authHeader =
      context.endpointType === 'anthropic'
        ? `x-api-key: $${context.apiKeyEnv}`
        : `Authorization: Bearer $${context.apiKeyEnv}`
    const headers = [
      `  -H "${authHeader}" \\`,
      ...(context.endpointType === 'anthropic'
        ? [`  -H "anthropic-version: 2023-06-01" \\`]
        : []),
      `  -H "Content-Type: ${contentType}" \\`,
    ]
    return [
      `curl -X ${method} ${url} \\`,
      ...headers,
      `  -d '${bodyJson.split('\n').join('\n     ')}'`,
    ].join('\n')
  }

  if (language === 'python') {
    const headers =
      context.endpointType === 'anthropic'
        ? `{"x-api-key": os.environ["${context.apiKeyEnv}"], "anthropic-version": "2023-06-01", "Content-Type": "${contentType}"}`
        : `{"Authorization": f"Bearer {os.environ['${context.apiKeyEnv}']}", "Content-Type": "${contentType}"}`
    return [
      'import os',
      'import requests',
      '',
      `response = requests.request(`,
      `    "${method}",`,
      `    "${url}",`,
      `    headers=${headers},`,
      `    json=${pythonLiteral(body, 4)},`,
      ')',
      'response.raise_for_status()',
      'print(response.json())',
    ].join('\n')
  }

  const typeLine =
    language === 'typescript'
      ? `const payload: Record<string, unknown> = ${bodyJson}`
      : `const payload = ${bodyJson}`
  return [
    typeLine,
    '',
    `const response = await fetch('${url}', {`,
    `  method: '${method}',`,
    `  headers: {`,
    ...authorizationHeaders(context).map((header) => `    ${header},`),
    `    'Content-Type': '${contentType}',`,
    `  },`,
    `  body: JSON.stringify(payload),`,
    `})`,
    '',
    `if (!response.ok) throw new Error(\`HTTP \${response.status}\`)`,
    `console.log(await response.json())`,
  ].join('\n')
}
