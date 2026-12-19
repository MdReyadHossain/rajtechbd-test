export class CloudinaryDto {
    static uploadImage() {
        return {
            schema: {
                type: 'object',
                properties: {
                    image: {
                        type: 'string',
                        format: 'binary',
                    },
                },
            },
        };
    }

    static uploadFile() {
        return {
            schema: {
                type: 'object',
                properties: {
                    file: {
                        type: 'string',
                        format: 'binary',
                    },
                },
            },
        };
    }

    static uploadFiles() {
        return {
            schema: {
                type: 'object',
                properties: {
                    files: {
                        type: 'array',
                        items: {
                            type: 'string',
                            format: 'binary',
                        },
                    },
                },
            },
        };
    }
}
