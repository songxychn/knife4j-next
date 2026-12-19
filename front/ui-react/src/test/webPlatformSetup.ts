import { mock } from 'bun:test';
import * as antdMock from '../__mocks__/antd';
import * as iconsMock from '../__mocks__/@ant-design/icons';
import * as i18nextMock from '../__mocks__/react-i18next';

// Use the actual npm implementation: Bun's Response.blob() appends charset=utf-8
// to text/json MIME types. Loading by file path avoids Bun's built-in undici.
const { Response, Request, Headers, FormData } = await import('undici/index.js');
Object.assign(globalThis, { Response, Request, Headers, FormData });

// Lightweight UI mocks belong only to the pure-logic unit test suite.
mock.module('antd', () => antdMock);
mock.module('@ant-design/icons', () => iconsMock);
mock.module('react-i18next', () => i18nextMock);
