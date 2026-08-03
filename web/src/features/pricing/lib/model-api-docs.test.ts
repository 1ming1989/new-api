import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { ENDPOINT_TEMPLATES } from '../../models/constants'
import type { PricingModel } from '../types'
import {
  buildModelCodeSample,
  buildSupportedParameters,
  getModelApiCategory,
  getReadableConstraints,
} from './model-api-docs'

function pricingModel(overrides: Partial<PricingModel>): PricingModel {
  return {
    id: 1,
    model_name: 'fixture-model',
    quota_type: 1,
    model_ratio: 0,
    completion_ratio: 0,
    enable_groups: ['default'],
    ...overrides,
  }
}

describe('configurable model API documentation', () => {
  test('provides a reusable generic openai-video admin template', () => {
    const template = ENDPOINT_TEMPLATES['openai-video']

    assert.equal(template.path, '/v1/videos')
    assert.equal(template.method, 'POST')
    assert.deepEqual(
      template.parameters?.map((parameter) => parameter.name),
      ['model', 'prompt', 'duration', 'aspect_ratio', 'images', 'videos', 'audios']
    )
    assert.equal(template.example?.model, 'your-video-model')
    assert.equal(JSON.stringify(template).includes('viraldance633'), false)
  })

  test('recognizes openai-video endpoint support before model-name heuristics', () => {
    const model = pricingModel({
      model_name: 'plain-model-name',
      supported_endpoint_types: ['openai-video'],
    })

    assert.equal(getModelApiCategory(model), 'video')
    assert.deepEqual(
      buildSupportedParameters(model).map((parameter) => parameter.name),
      ['model', 'prompt', 'duration', 'aspect_ratio', 'images', 'videos', 'audios']
    )
  })

  test('uses configured parameters and renders configured constraints readably', () => {
    const model = pricingModel({
      endpoint_docs: {
        'openai-video': {
          path: '/v1/videos',
          method: 'POST',
          parameters: [
            { name: 'prompt', type: 'string', required: true },
            { name: 'duration', type: 'integer', description: 'Video length' },
          ],
          constraints: [
            {
              parameter: 'duration',
              description: 'Supported values depend on the selected model.',
            },
          ],
        },
      },
      supported_endpoint_types: ['openai-video'],
    })

    assert.deepEqual(
      buildSupportedParameters(model).map((parameter) => parameter.name),
      ['prompt', 'duration']
    )
    assert.deepEqual(getReadableConstraints(model), [
      {
        label: 'duration',
        description: 'Supported values depend on the selected model.',
      },
    ])
  })

  test('builds video HTTP samples for every language without chat fallback', () => {
    const context = {
      baseUrl: 'https://api.example.com',
      apiKeyEnv: 'NEW_API_KEY',
      modelName: 'viraldance633',
      endpointType: 'openai-video',
      endpointPath: '/v1/videos',
      example: { model: 'viraldance633', prompt: 'A paper boat' },
    }

    for (const language of ['curl', 'python', 'typescript', 'javascript'] as const) {
      const sample = buildModelCodeSample(language, context)
      assert.match(sample, /\/v1\/videos/)
      assert.doesNotMatch(sample, /messages|chat\.completions/)
    }
    assert.match(buildModelCodeSample('python', context), /import requests/)
    assert.match(buildModelCodeSample('typescript', context), /fetch\(/)
  })

  test('keeps legacy chat parameter and sample fallbacks', () => {
    const model = pricingModel({
      model_name: 'legacy-chat-model',
      supported_endpoint_types: ['openai'],
    })

    assert.equal(getModelApiCategory(model), 'chat')
    assert.equal(buildSupportedParameters(model)[0]?.name, 'temperature')
    assert.match(
      buildModelCodeSample('curl', {
        baseUrl: 'https://api.example.com',
        apiKeyEnv: 'NEW_API_KEY',
        modelName: model.model_name,
        endpointType: 'openai',
        endpointPath: '/v1/chat/completions',
      }),
      /messages/
    )
  })
})
