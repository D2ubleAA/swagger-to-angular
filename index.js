#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const CodeGen = require('swagger-js-codegen').CodeGen;
const yaml = require('js-yaml');

// Define help information
const helpInfo = `
Usage: swagger-to-angular [options]

Options:
  -h, --help        output usage information
  -i, --input       Path to your Swagger or OpenAPI definition file (.json or .yaml).
  -o, --output      Path to your Angular project where the services will be created.
  -t, --test        Generate unit test files for the services.

Example:
  swagger-to-angular -i ./swagger.json -o ./angularProject -t
`;

let inputPath = null;
let outputPath = null;
let generateTest = false;

// Parse command-line arguments
for (let i = 2; i < process.argv.length; i++) {
    switch (process.argv[i]) {
        case '-h':
        case '--help':
            console.log(helpInfo);
            process.exit(0);
            break;
        case '-i':
        case '--input':
            inputPath = process.argv[++i];
            break;
        case '-o':
        case '--output':
            outputPath = process.argv[++i];
            break;
        case '-t':
        case '--test':
            generateTest = true;
            break;
        default:
            console.error(`Unknown parameter: ${process.argv[i]}`);
            console.log(helpInfo);
            process.exit(1);
    }
}

if (!inputPath || !outputPath) {
    console.error('Both input and output paths are required');
    console.log(helpInfo);
    process.exit(1);
}

// Get input parameters
const swaggerFile = inputPath;
const projectFolder = outputPath;

// Start timing
console.time('Total generation time');

// Read Swagger file (JSON or YAML)
let swagger;
const swaggerData = fs.readFileSync(swaggerFile, 'utf-8');
if (path.extname(swaggerFile) === '.json') {
    swagger = JSON.parse(swaggerData);
} else if (path.extname(swaggerFile) === '.yaml') {
    swagger = yaml.load(swaggerData);
} else {
    console.error('Unknown file format. Please provide a .json or .yaml file.');
    process.exit(1);
}

// Get the base URL from the Swagger/OpenAPI file
let globalBaseUrl;
if (swagger.swagger) { // Swagger 2.0
    globalBaseUrl = swagger.host + (swagger.basePath || '');
} else if (swagger.openapi) { // OpenAPI 3.0+
    globalBaseUrl = swagger.servers ? swagger.servers[0].url ? swagger.servers[0].url : '' : '';
} else {
    console.error('Unable to determine Swagger/OpenAPI version. Please make sure your definition file is correctly formatted.');
    process.exit(1);
}

// Define the base service
const baseService = `
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
@Injectable({
  providedIn: 'root'
})
export class BaseService {
  protected baseUrl: string;

  constructor(protected http: HttpClient, baseUrl: string) {
    this.baseUrl = baseUrl;
  }
}
`;

// Save the base service
fs.writeFileSync(path.join(projectFolder, 'base.service.ts'), baseService);

// Counter for the number of generated services
let serviceCount = 0;

// Generate services from Swagger
Object.keys(swagger.paths).forEach(endpoint => {
    // Override the global base URL if 'servers' block is present at the path level
    let pathBaseUrl = globalBaseUrl;
    if (swagger.paths[endpoint].servers && swagger.paths[endpoint].servers.length > 0) {
        pathBaseUrl = swagger.paths[endpoint].servers[0].url;
    }
    Object.keys(swagger.paths[endpoint]).forEach(method => {
        // Ignore 'servers' key in path object
        if (method === 'servers') return;
        
        const operation = swagger.paths[endpoint][method];
        const operationId = operation.operationId;
        
        // Override the path base URL if 'servers' block is present in the operation
        let baseUrl = pathBaseUrl;
        if (operation.servers && operation.servers.length > 0) {
            baseUrl = operation.servers[0].url;
        }

        // Get operation parameters
        let parameters = '';
        if (operation.parameters && operation.parameters.length > 0) {
            parameters = operation.parameters.map(param => `${param.name}: ${param.type}`).join(', ');
        }

        // Generate service
        const service = `
import { Injectable } from '@angular/core';
import { BaseService } from './base.service';
@Injectable({
  providedIn: 'root'
})
export class ${operationId}Service extends BaseService {
  constructor(http: HttpClient) {
    super(http, '${baseUrl}');
  }
  ${method}(${parameters}) {
    const url = this.baseUrl + '${endpoint}';
    return this.http.${method}(url, {params: {${parameters}}});
  }
}
`;
        
        // Generate testing file
                const test = `
        import { TestBed } from '@angular/core/testing';
        import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
        import { ${operationId}Service } from './${operationId}.service';

        describe('${operationId}Service', () => {
          let service: ${operationId}Service;
          let httpMock: HttpTestingController;

          beforeEach(() => {
            TestBed.configureTestingModule({
              imports: [HttpClientTestingModule],
              providers: [${operationId}Service]
            });

            service = TestBed.get(${operationId}Service);
            httpMock = TestBed.get(HttpTestingController);
          });

          afterEach(() => {
            httpMock.verify();
          });

          it('should be created', () => {
            expect(service).toBeTruthy();
          });

          it('should perform ${method} request', () => {
            service.${method}(${parameters}).subscribe();

            const req = httpMock.expectOne(service.baseUrl + '${endpoint}');
            expect(req.request.method).toBe('${method.toUpperCase()}');
          });
        });
        `;

        // Save the service and test file
        const fileName = `${operationId}.service.ts`;
        fs.writeFileSync(path.join(projectFolder, fileName), service);
        if (generateTest) fs.writeFileSync(path.join(projectFolder, `${operationId}.service.spec.ts`), test);

        // Log the service generation and increment the counter
        generateTest ? console.log(`${fileName} and unit-test ${${operationId}.service.spec.ts} files generated`) : console.log(`${fileName} generated`);
        serviceCount++;
    });
});

// End timing and log the results
console.timeEnd('Total generation time');
console.log(`Total services generated: ${serviceCount}`);

