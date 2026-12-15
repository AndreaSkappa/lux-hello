import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    'aiux-color-swatch|lux-hello': {
                        table: 'sys_aix_color_swatch'
                        id: '72452d018eb9d0e98c0ff6aa085c9ad0'
                    }
                    'aiux-experience-page-rel|x-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '2db794d1c57725bff24c3b76631e7f1a'
                    }
                    'aiux-experience-page-rel|x-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '462ec2aed0975192d56230aa2ba4e10e'
                    }
                    'aiux-experience-prop|appHeadCss': {
                        table: 'sys_aix_experience_properties'
                        id: '496c7813fc6efae3b82b4ebc5d214336'
                    }
                    'aiux-experience-prop|appPlatform': {
                        table: 'sys_aix_experience_properties'
                        id: 'aa9105da9099b07df2c9d097cba5195b'
                    }
                    'aiux-experience-prop|appTailwindCss': {
                        table: 'sys_aix_experience_properties'
                        id: '928e7bc0c23c07e9810e433c817642c4'
                    }
                    'aiux-experience|lux-hello': {
                        table: 'sys_aix_experience'
                        id: '765d3bc2515c1569fbff6d9f80fa272b'
                    }
                    'aiux-layout-widget|lifecycle': {
                        table: 'sys_aix_widget'
                        id: '17b3f6e1f1190aa7b6dcd4de5b72b1f3'
                    }
                    'aiux-page-widget|x-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_widget'
                        id: '281e6201cb369539a18c6f1e0330e2b9'
                    }
                    'aiux-page-widget|x-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_widget'
                        id: 'b2250522e686b08f64139160168693c1'
                    }
                    'aiux-page|x-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_page'
                        id: '0b5f1536962e3bbb070d38e69f8680c7'
                    }
                    'aiux-page|x-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_page'
                        id: '84ca2a80be20c2e21237e02033466d95'
                    }
                    'aiux-project|x-lux-hello-lux-hello': {
                        table: 'sys_aix_project'
                        id: '44e83e257b985d7bcb9d69af751e9ca3'
                    }
                    'aiux-theme|lux-hello': {
                        table: 'sys_aix_theme'
                        id: '3733a5c5ae301a0839d1d9b8b4023c7c'
                    }
                    'aiux-widget|x-lux-hello-lux-hello-hello-world': {
                        table: 'sys_aix_widget'
                        id: '170fef26e2fe4f939ffe09fe23cd0295'
                    }
                    bom_json: {
                        table: 'sys_module'
                        id: '84ad33fa432b42e4beb3ba3260bc367e'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: 'd1e372dd270f491b9a6f6e6efb4a2485'
                    }
                    'sys-analytics-app|lux-hello': {
                        table: 'sys_analytics_app'
                        id: '3813fc34636259c7f109156ec17a081f'
                    }
                }
                composite: [
                    {
                        table: 'sn_glider_source_artifact_m2m'
                        id: '049c8aa4a3734d68a10890e90e14b7e4'
                        key: {
                            application_file: '44e83e257b985d7bcb9d69af751e9ca3'
                            source_artifact: 'af2c102ca04c44a7a202b2eae4ba1531'
                        }
                    },
                    {
                        table: 'sn_glider_source_artifact'
                        id: 'af2c102ca04c44a7a202b2eae4ba1531'
                        key: {
                            name: 'aiux-source 44e83e257b985d7bcb9d69af751e9ca3'
                        }
                    },
                ]
            }
        }
    }
}
